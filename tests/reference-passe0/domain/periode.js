"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bornesPeriode = bornesPeriode;
exports.depensesPrevues = depensesPrevues;
/**
 * Dépenses prévues sur une période (jour, semaine, mois).
 *
 * Sert au filtre de la fenêtre principale : « qu'est-ce qui est prévu aujourd'hui,
 * cette semaine, ce mois ? » — calculé avec le même moteur que le diagnostic.
 */
const charges_1 = require("./charges");
const iso = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
function bornesPeriode(vue, reference = new Date()) {
    const debut = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
    if (vue === 'jour')
        return { debut, fin: debut };
    if (vue === 'semaine') {
        const decalage = (debut.getDay() + 6) % 7; // lundi = 0
        const lundi = new Date(debut);
        lundi.setDate(debut.getDate() - decalage);
        const dimanche = new Date(lundi);
        dimanche.setDate(lundi.getDate() + 6);
        return { debut: lundi, fin: dimanche };
    }
    const premier = new Date(debut.getFullYear(), debut.getMonth(), 1);
    const dernier = new Date(debut.getFullYear(), debut.getMonth() + 1, 0);
    return { debut: premier, fin: dernier };
}
function depensesPrevues(charges, engagements, besoins, vue, reference = new Date()) {
    const { debut, fin } = bornesPeriode(vue, reference);
    const items = [];
    for (let curseur = new Date(debut); curseur <= fin; curseur.setDate(curseur.getDate() + 1)) {
        const jour = new Date(curseur);
        for (const charge of charges) {
            if (!(0, charges_1.chargeEstApplicableLeJour)(charge, jour))
                continue;
            const montant = (0, charges_1.getMontantChargePourDate)(charge, jour);
            if (montant <= 0)
                continue;
            items.push({
                dateISO: iso(jour),
                libelle: charge.libelle,
                montant,
                type: 'charge',
                chargeId: charge.id,
                moment: charge.moment,
            });
        }
    }
    for (const engagement of engagements) {
        const date = (0, charges_1.parseJourLocal)(engagement.datePrevueRemb);
        if (!date)
            continue;
        if (date < debut || date > fin)
            continue;
        items.push({
            dateISO: iso(date),
            libelle: engagement.libelle,
            montant: engagement.montant,
            type: 'engagement',
        });
    }
    for (const besoin of besoins) {
        if (besoin.realise)
            continue;
        const date = (0, charges_1.parseJourLocal)(besoin.datePrevue);
        if (!date)
            continue;
        if (date < debut || date > fin)
            continue;
        items.push({ dateISO: iso(date), libelle: besoin.libelle, montant: besoin.montant, type: 'besoin' });
    }
    // Ordre : moment de la journée (matin, midi, soir), puis ceux sans moment,
    // puis la date, puis le montant décroissant.
    const rangMoment = (moment) => moment === 'matin' ? 0 : moment === 'midi' ? 1 : moment === 'soir' ? 2 : 3;
    items.sort((a, b) => {
        const rangA = rangMoment(a.moment);
        const rangB = rangMoment(b.moment);
        if (rangA !== rangB)
            return rangA - rangB;
        if (a.dateISO !== b.dateISO)
            return a.dateISO < b.dateISO ? -1 : 1;
        return b.montant - a.montant;
    });
    return {
        debutISO: iso(debut),
        finISO: iso(fin),
        total: items.reduce((somme, item) => somme + item.montant, 0),
        items,
    };
}
