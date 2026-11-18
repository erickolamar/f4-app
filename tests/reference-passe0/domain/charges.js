"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseJourLocal = parseJourLocal;
exports.getMontantChargePourDate = getMontantChargePourDate;
exports.chargeEstApplicableLeJour = chargeEstApplicableLeJour;
exports.toISODate = toISODate;
exports.descriptionParametrage = descriptionParametrage;
exports.calculerTotalMensuelCharge = calculerTotalMensuelCharge;
const JOURS_FR = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
/**
 * Parse une date « AAAA-MM-JJ » à minuit **local**.
 * `new Date('2026-03-05')` donne minuit UTC, soit 01:00 en UTC+1 : comparer cette
 * valeur à un minuit local décalait les échéances d'un jour.
 */
function parseJourLocal(valeur) {
    if (!valeur)
        return null;
    const correspondance = /^(\d{4})-(\d{2})-(\d{2})/.exec(valeur);
    if (!correspondance) {
        const date = new Date(valeur);
        return Number.isNaN(date.getTime()) ? null : date;
    }
    const [, annee, mois, jour] = correspondance;
    return new Date(Number(annee), Number(mois) - 1, Number(jour));
}
function dateInRange(date, debut, fin, recurrentAnnuel) {
    const d = debut.length === 5 ? `${date.getFullYear()}-${debut}` : debut;
    const f = fin.length === 5 ? `${date.getFullYear()}-${fin}` : fin;
    const dDebut = parseJourLocal(d);
    const dFin = parseJourLocal(f);
    if (!dDebut || !dFin)
        return false;
    if (recurrentAnnuel) {
        const md = (x) => x.getMonth() * 100 + x.getDate();
        const cur = md(date);
        const start = md(dDebut);
        const end = md(dFin);
        if (start <= end)
            return cur >= start && cur <= end;
        return cur >= start || cur <= end;
    }
    return date >= dDebut && date <= dFin;
}
function montantDepuisTranches(tranches, date) {
    const jourSemaine = JOURS_FR[date.getDay()];
    let total = 0;
    for (const tranche of tranches) {
        if (tranche.jours === 'Tous les jours')
            total += tranche.montant;
        else if (tranche.jours === 'Lun-Ven' && date.getDay() >= 1 && date.getDay() <= 5)
            total += tranche.montant;
        else if (tranche.jours === 'Sam-Dim' && (date.getDay() === 0 || date.getDay() === 6))
            total += tranche.montant;
        else if (tranche.jours === jourSemaine)
            total += tranche.montant;
    }
    return total;
}
/** Montant d'une charge pour une date : exclusion > exception > tranches > montant simple. */
function getMontantChargePourDate(charge, date) {
    const montant = montantBrutCharge(charge, date);
    if (montant <= 0)
        return 0;
    // Une avance déjà payée vient en déduction de l'échéance correspondante.
    const jour = toISODate(date);
    const credit = (charge.avances || [])
        .filter((avance) => avance.date === jour)
        .reduce((total, avance) => total + avance.montant, 0);
    return Math.max(0, montant - credit);
}
function montantBrutCharge(charge, date) {
    if (charge.dateEffet) {
        const effet = parseJourLocal(charge.dateEffet);
        if (effet && date < effet)
            return 0;
    }
    const exclu = (charge.periodesExclusion || []).some((p) => dateInRange(date, p.dateDebut, p.dateFin, p.recurrentAnnuel));
    if (exclu)
        return 0;
    const exception = (charge.periodesException || []).find((p) => dateInRange(date, p.dateDebut, p.dateFin, p.recurrentAnnuel));
    if (exception)
        return montantDepuisTranches(exception.tranches, date);
    if (charge.tranchesHebdo && charge.tranchesHebdo.length > 0) {
        return montantDepuisTranches(charge.tranchesHebdo, date);
    }
    return charge.montant;
}
/** La charge tombe-t-elle ce jour-là (au sens de la périodicité) ? */
function chargeEstApplicableLeJour(charge, date) {
    const dow = date.getDay();
    switch (charge.periode) {
        case 'Tous les jours':
            return true;
        case 'Lun-Ven':
            return dow >= 1 && dow <= 5;
        case 'Sam-Dim':
            return dow === 0 || dow === 6;
        case 'Mensuel':
            return charge.jourDuMois === date.getDate();
        case 'Ponctuel': {
            if (!charge.dateSpecifique)
                return false;
            const y = date.getFullYear();
            const m = String(date.getMonth() + 1).padStart(2, '0');
            const d = String(date.getDate()).padStart(2, '0');
            return charge.dateSpecifique === `${y}-${m}-${d}`;
        }
        default:
            return false;
    }
}
function toISODate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}
/** Décrit le paramétrage d'une dépense en une ligne lisible (filigrane du planning). */
function descriptionParametrage(charge) {
    const montant = (valeur) => `${Math.round(valeur).toLocaleString('fr-FR')} FCFA`;
    if (charge.tranchesHebdo && charge.tranchesHebdo.length > 0) {
        const morceaux = charge.tranchesHebdo
            .filter((tranche) => tranche.montant > 0)
            .map((tranche) => {
            const jours = tranche.jours === 'Tous les jours'
                ? 'tous les jours'
                : tranche.jours === 'Lun-Ven'
                    ? 'lun-ven'
                    : tranche.jours === 'Sam-Dim'
                        ? 'sam-dim'
                        : tranche.jours.toLowerCase();
            return `${montant(tranche.montant)}/${jours}`;
        });
        const base = morceaux.join(' · ');
        if (charge.periode === 'Mensuel' && charge.jourDuMois) {
            return `${base} · le ${charge.jourDuMois} du mois`;
        }
        return base;
    }
    switch (charge.periode) {
        case 'Tous les jours':
            return `${montant(charge.montant)} par jour`;
        case 'Lun-Ven':
            return `${montant(charge.montant)} par jour, lun-ven`;
        case 'Sam-Dim':
            return `${montant(charge.montant)} le sam-dim`;
        case 'Mensuel':
            return `${montant(charge.montant)}${charge.jourDuMois ? ` le ${charge.jourDuMois}` : ''} de chaque mois`;
        case 'Ponctuel':
            return `${montant(charge.montant)} une fois${charge.dateSpecifique ? ` le ${charge.dateSpecifique}` : ''}`;
        default:
            return montant(charge.montant);
    }
}
/** Total d'une charge sur un mois donné, tranches/exceptions/exclusions incluses. */
function calculerTotalMensuelCharge(charge, moisRef) {
    if (charge.periode === 'Mensuel') {
        if (!charge.jourDuMois)
            return 0;
        const occ = new Date(moisRef.getFullYear(), moisRef.getMonth(), charge.jourDuMois);
        if (occ.getMonth() !== moisRef.getMonth())
            return 0;
        return getMontantChargePourDate(charge, occ);
    }
    if (charge.periode === 'Ponctuel') {
        if (!charge.dateSpecifique)
            return 0;
        const d = new Date(charge.dateSpecifique);
        if (d.getFullYear() !== moisRef.getFullYear() || d.getMonth() !== moisRef.getMonth())
            return 0;
        return getMontantChargePourDate(charge, d);
    }
    const annee = moisRef.getFullYear();
    const mois = moisRef.getMonth();
    const nbJours = new Date(annee, mois + 1, 0).getDate();
    let total = 0;
    for (let jour = 1; jour <= nbJours; jour++) {
        const d = new Date(annee, mois, jour);
        if (chargeEstApplicableLeJour(charge, d)) {
            total += getMontantChargePourDate(charge, d);
        }
    }
    return total;
}
