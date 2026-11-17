// Journalise uniformément toutes les mutations métier (Passe 0, risque 04).
const fs = require("fs");
const path = require("path");

const fichier = path.join(__dirname, "..", "src", "store", "useAppStore.ts");
let source = fs.readFileSync(fichier, "utf8");

// 1. Helper interne au store, juste après la création du créateur.
const ancre = "    (set, get) => ({";
const helper = `    (set, get) => ({
      // Trace uniforme : toute mutation métier laisse une entrée de journal.
      // (défini ici pour rester au plus près des actions)`;
if (!source.includes(ancre)) {
  console.error("ancre introuvable");
  process.exit(1);
}

// 2. Remplacements : chaque action écrit aussi dans journal.
const remplacements = [
  [
    "      addCharge: (c) => set((s) => ({ charges: [...s.charges, { ...c, id: uid(), dateEffet: c.dateEffet || new Date().toISOString() }] })),",
    `      addCharge: (c) => {
        const charge: Charge = { ...c, id: uid(), dateEffet: c.dateEffet || new Date().toISOString() };
        set((s) => ({
          charges: [...s.charges, charge],
          journal: [...s.journal, tracer('charge', charge.libelle, undefined, charge)],
        }));
      },`,
  ],
  [
    "      deleteCharge: (id) => set((s) => ({ charges: s.charges.filter((x) => x.id !== id) })),",
    `      deleteCharge: (id) => {
        const ancienne = get().charges.find((x) => x.id === id);
        set((s) => ({
          charges: s.charges.filter((x) => x.id !== id),
          journal: [...s.journal, tracer('charge', ancienne?.libelle || id, ancienne, undefined)],
        }));
      },`,
  ],
  [
    "      addEngagement: (e) => set((s) => ({ engagements: [...s.engagements, { ...e, id: uid() }] })),",
    `      addEngagement: (e) => {
        const engagement: Engagement = { ...e, id: uid() };
        set((s) => ({
          engagements: [...s.engagements, engagement],
          journal: [...s.journal, tracer('engagement', engagement.libelle, undefined, engagement)],
        }));
      },`,
  ],
  [
    "      deleteEngagement: (id) => set((s) => ({ engagements: s.engagements.filter((x) => x.id !== id) })),",
    `      deleteEngagement: (id) => {
        const ancien = get().engagements.find((x) => x.id === id);
        set((s) => ({
          engagements: s.engagements.filter((x) => x.id !== id),
          journal: [...s.journal, tracer('engagement', ancien?.libelle || id, ancien, undefined)],
        }));
      },`,
  ],
  [
    "      addBesoin: (b) => set((s) => ({ besoins: [...s.besoins, { ...b, id: uid() }] })),",
    `      addBesoin: (b) => {
        const besoin: Besoin = { ...b, id: uid() };
        set((s) => ({
          besoins: [...s.besoins, besoin],
          journal: [...s.journal, tracer('besoin', besoin.libelle, undefined, besoin)],
        }));
      },`,
  ],
  [
    "      deleteBesoin: (id) => set((s) => ({ besoins: s.besoins.filter((x) => x.id !== id) })),",
    `      deleteBesoin: (id) => {
        const ancien = get().besoins.find((x) => x.id === id);
        set((s) => ({
          besoins: s.besoins.filter((x) => x.id !== id),
          journal: [...s.journal, tracer('besoin', ancien?.libelle || id, ancien, undefined)],
        }));
      },`,
  ],
  [
    "      addEntree: (e) => set((s) => ({ entrees: [...s.entrees, { ...e, id: uid() }] })),",
    `      addEntree: (e) => {
        const entree: EntreeFinanciere = { ...e, id: uid() };
        set((s) => ({
          entrees: [...s.entrees, entree],
          journal: [...s.journal, tracer('entree', entree.libelle, undefined, entree)],
        }));
      },`,
  ],
  [
    "      deleteEntree: (id) => set((s) => ({ entrees: s.entrees.filter((x) => x.id !== id) })),",
    `      deleteEntree: (id) => {
        const ancienne = get().entrees.find((x) => x.id === id);
        set((s) => ({
          entrees: s.entrees.filter((x) => x.id !== id),
          journal: [...s.journal, tracer('entree', ancienne?.libelle || id, ancienne, undefined)],
        }));
      },`,
  ],
  [
    "      addImprevu: (imp) => set((s) => ({ imprevus: [...s.imprevus, { ...imp, id: uid() }] })),",
    `      addImprevu: (imp) => {
        const imprevu: Imprevu = { ...imp, id: uid() };
        set((s) => ({
          imprevus: [...s.imprevus, imprevu],
          journal: [...s.journal, tracer('imprevu', imprevu.libelle, undefined, imprevu)],
        }));
      },`,
  ],
];

let total = 0;
for (const [avant, apres] of remplacements) {
  if (source.includes(avant)) {
    source = source.split(avant).join(apres);
    total += 1;
  }
}

// addValidation : la forme actuelle est multi-lignes, on l'instrumente à part.
const validationAvant = `      addValidation: (v) => set((s) => ({
        validations: [...s.validations, { ...v, id: uid() }],`;
if (source.includes(validationAvant)) {
  source = source.replace(
    validationAvant,
    `      addValidation: (v) => set((s) => ({
        validations: [...s.validations, { ...v, id: uid() }],
        journal: [...s.journal, tracer('validation', v.libelle, undefined, v)],`,
  );
  total += 1;
}

// 3. Ajoute le helper tracer au niveau module (hors du state, pour ne pas polluer le type).
const ancreCreate = "export const useAppStore = create<AppStore>()(";
if (!source.includes(ancreCreate)) {
  console.error("ancre de création introuvable");
  process.exit(1);
}
source = source.replace(
  ancreCreate,
  `/** Trace uniforme : toute mutation métier laisse une entrée de journal. */
function tracer(
  typeObjet: JournalEntry['typeObjet'],
  libelle: string,
  ancienneValeur?: unknown,
  nouvelleValeur?: unknown,
): JournalEntry {
  return {
    id: uid(),
    dateHeure: new Date().toISOString(),
    typeObjet,
    libelle,
    ancienneValeur,
    nouvelleValeur,
    periodeDebut: new Date().toISOString(),
  };
}

${ancreCreate}`,
);

fs.writeFileSync(fichier, source, "utf8");
console.log(`${total} mutation(s) journalisée(s) + helper tracer ajouté`);
