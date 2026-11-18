"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.construireRapport = construireRapport;
const periode_1 = require("./periode");
const iso = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
function construireRapport(charges, validations, engagements, besoins, vue, reference = new Date()) {
    const { debut, fin } = (0, periode_1.bornesPeriode)(vue, reference);
    const debutISO = iso(debut);
    const finISO = iso(fin);
    const prevuPeriode = (0, periode_1.depensesPrevues)(charges, engagements, besoins, vue, reference);
    const validationsPeriode = validations.filter((validation) => validation.date >= debutISO && validation.date <= finISO);
    const reel = validationsPeriode.reduce((somme, validation) => somme + validation.montantReel, 0);
    const imprévus = validationsPeriode.filter((validation) => validation.imprévu === true);
    const montantImprevus = imprévus.reduce((somme, validation) => somme + validation.montantReel, 0);
    // Regroupement par libellé : prévu (plan) vs réel (validations)
    const parLibelle = new Map();
    for (const item of prevuPeriode.items) {
        const cle = item.libelle.toLowerCase();
        const ligne = parLibelle.get(cle) ?? { libelle: item.libelle, prevu: 0, reel: 0 };
        ligne.prevu += item.montant;
        parLibelle.set(cle, ligne);
    }
    for (const validation of validationsPeriode) {
        const cle = validation.libelle.toLowerCase();
        const ligne = parLibelle.get(cle) ?? { libelle: validation.libelle, prevu: 0, reel: 0 };
        ligne.reel += validation.montantReel;
        parLibelle.set(cle, ligne);
    }
    const lignes = [...parLibelle.values()].sort((a, b) => Math.abs(b.reel - b.prevu) - Math.abs(a.reel - a.prevu));
    const prevu = prevuPeriode.total;
    const base = Math.max(prevu, reel, 1);
    const tauxRespect = prevu === 0 ? (reel === 0 ? 100 : 0) : Math.max(0, Math.round((1 - Math.abs(reel - prevu) / base) * 100));
    return {
        debutISO,
        finISO,
        prevu,
        reel,
        ecart: reel - prevu,
        tauxRespect,
        nbImprevus: imprévus.length,
        montantImprevus,
        lignes,
    };
}
