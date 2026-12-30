// Transforme les fichiers publics de The PopuList 4.0 en un seul JSON pour le site.
// Usage : node scripts/import-populist.mjs [dossier d'un clone de popu-list/popu-list.github.io]
// Sans argument, les fichiers sont téléchargés depuis GitHub.
import { readFile, writeFile } from "node:fs/promises";

const BASE = "https://raw.githubusercontent.com/popu-list/popu-list.github.io/main/Data/";
const dossier = process.argv[2];
const lire = async (nom) => {
  if (dossier) return readFile(`${dossier}/Data/${nom}`, "utf8");
  const r = await fetch(BASE + encodeURIComponent(nom));
  if (!r.ok) throw new Error(`${nom} : HTTP ${r.status}`);
  return r.text();
};
const lignes = (texte, sep) => {
  const [tete, ...reste] = texte.replace(/^\uFEFF/, "").trim().split(/\r?\n/);
  const cles = tete.split(sep);
  return reste.map((l) => Object.fromEntries(l.split(sep).map((v, i) => [cles[i], v.replace(/^"|"$/g, "")])));
};
const nom = (n) => n.replace("_", " ");
const r1 = (n) => Math.round(n * 10) / 10;

const P = lignes(await lire("P.csv"), ",");
const partis = lignes(await lire("The PopuList 4.0.csv"), ";");

const pays = {};
const annees = {};
for (const l of P) {
  const part = Number(l.right_votes) + Number(l.right_populist_votes);
  const p = (pays[l.country_code] ??= { code: l.country_code, nom: nom(l.country_name), serie: [], partis: [] });
  // Part nulle sur les années sans donnée : on garde null, pas zéro.
  p.serie.push([Number(l.year), l.right_votes === "NA" ? null : r1(part)]);
  const a = (annees[l.year] ??= { v: 0, w: 0 });
  if (l.right_votes !== "NA") { a.v += part * Number(l.weight); a.w += Number(l.weight); }
  if (l.year === "2026") p.poids = Number(l.weight);
}
const parNom = Object.fromEntries(Object.values(pays).map((p) => [p.nom, p]));
for (const x of partis) {
  if (x.farright !== "1" || !parNom[x.country_name]) continue;
  const debut = Number(x.farright_start), fin = Number(x.farright_end);
  parNom[x.country_name].partis.push({
    sigle: x.party_name_short, nom: x.party_name, anglais: x.party_name_english,
    depuis: debut > 1900 ? debut : null, jusque: fin < 2100 ? fin : null,
    limite: x.farright_bl === "1", parlement: x.in_parliament === "1",
  });
}
for (const p of Object.values(pays)) p.serie.sort((a, b) => a[0] - b[0]);
const europe = Object.entries(annees).map(([a, { v, w }]) => [Number(a), r1(v / w)]).sort((a, b) => a[0] - b[0]);

await writeFile("src/_data/populist.json", JSON.stringify({ version: "4.0", europe, pays }, null, 1) + "\n");
console.log(`${Object.keys(pays).length} pays, ${europe.length} années, dernière valeur ${europe.at(-1)}`);
