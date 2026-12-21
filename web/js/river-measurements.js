(function (root) {
  "use strict";
  const PH = "1302";
  const CONDUCTIVITY = "1303";
  const PARAMETERS = [
    { code: PH, label: "pH", unitCode: "264", unit: "unité pH" },
    { code: CONDUCTIVITY, label: "Conductivité à 25 °C", unitCode: "147", unit: "µS/cm" },
  ];
  const comparedFields = ["code_station", "code_parametre", "code_unite", "code_support",
    "code_fraction", "code_methode_analyse"];
  const finite = value => typeof value === "number" && Number.isFinite(value);
  const known = value => typeof value === "string" && value.trim().length > 0;
  const validDate = value => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const timestamp = Date.parse(value + "T00:00:00Z");
    return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
  };

  function readArchive(archive) {
    if (archive?.station?.code !== "06093050" || !Array.isArray(archive.rows) ||
        archive.rows.length !== archive.count || archive.count > 100) {
      throw new Error("Archive incomplète ou station inattendue.");
    }
    const source = new URL(archive.first);
    if (source.origin !== "https://hubeau.eaufrance.fr" ||
        source.pathname !== "/api/v2/qualite_rivieres/analyse_pc" ||
        source.searchParams.get("code_station") !== archive.station.code ||
        source.searchParams.get("code_parametre") !== "1302,1303") {
      throw new Error("Source Hub’Eau non reconnue.");
    }
    const seen = new Set();
    const samples = new Map();
    for (const row of archive.rows) {
      if (!row || row.code_station !== archive.station.code ||
          !/^\d+$/.test(row.code_analyse ?? "") || !known(row.code_prelevement) ||
          !validDate(row.date_prelevement) || seen.has(row.code_analyse) ||
          !PARAMETERS.some(spec => spec.code === row.code_parametre)) {
        throw new Error("Identifiant répété, date invalide ou donnée hors périmètre.");
      }
      seen.add(row.code_analyse);
      const key = row.code_prelevement;
      const sample = samples.get(key) ?? { key, date: row.date_prelevement, time: row.heure_prelevement, rows: new Map() };
      if (sample.date !== row.date_prelevement || sample.time !== row.heure_prelevement ||
          sample.rows.has(row.code_parametre)) throw new Error("Prélèvement incohérent ou ambigu.");
      sample.rows.set(row.code_parametre, row);
      samples.set(key, sample);
    }
    return { source: source.href, station: archive.station, samples,
      order: [...samples.values()].sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key)) };
  }

  function compareMeasurements(before, after, spec) {
    const no = reason => ({ comparable: false, delta: null, reason });
    if (!before || !after) return no("Mesure absente.");
    if (before.code_prelevement === after.code_prelevement) return no("Sélectionne deux prélèvements distincts.");
    if (before.code_parametre !== spec.code || before.code_unite !== spec.unitCode ||
        comparedFields.some(key => !known(before[key]) || before[key] !== after[key])) {
      return no("Unité, station, méthode, paramètre ou fraction non comparable.");
    }
    if ([before, after].some(row => row.code_qualification !== "1" || row.code_remarque !== "1" ||
        row.code_statut !== "3" || !finite(row.resultat))) {
      return no("Une mesure n’est pas validée, chiffrée ou quantifiée dans l’archive.");
    }
    const delta = Number((after.resultat - before.resultat).toFixed(6));
    if (!finite(delta)) return no("Écart non représentable.");
    return { comparable: true, delta, reason: null };
  }

  const api = { PARAMETERS, readArchive, compareMeasurements };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.RiverMeasurements = api;
})(typeof window !== "undefined" ? window : null);
