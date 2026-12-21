"use strict";
const $ = id => document.getElementById(id);
const fmt = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 3 });
const signed = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 3, signDisplay: "exceptZero" });
const before = $("before");
const after = $("after");
const textValue = row => typeof row?.resultat === "number" && Number.isFinite(row.resultat) ?
  fmt.format(row.resultat) + " " + row.symbole_unite : "Indisponible";

fetch("data/rhone-lyon-2024.json").then(response => {
  if (!response.ok) throw new Error("Archive indisponible.");
  return response.json();
}).then(archive => {
  const { PARAMETERS, readArchive, compareMeasurements } = window.RiverMeasurements;
  const parsed = readArchive(archive);
  if (parsed.order.length < 2) throw new Error("Deux prélèvements sont requis.");
  for (const sample of parsed.order) {
    for (const select of [before, after]) {
      const option = document.createElement("option");
      option.value = sample.key;
      option.textContent = sample.date.split("-").reverse().join("/") +
        (sample.time ? " · " + sample.time.slice(0, 5) : "");
      select.append(option);
    }
  }
  after.selectedIndex = parsed.order.length - 1;
  $("raw-source").href = parsed.source;
  $("raw-source").hidden = false;
  function render() {
    const a = parsed.samples.get(before.value);
    const b = parsed.samples.get(after.value);
    let count = 0;
    const rows = PARAMETERS.map(spec => {
      const x = a.rows.get(spec.code);
      const y = b.rows.get(spec.code);
      const result = compareMeasurements(x, y, spec);
      if (result.comparable) count++;
      const tr = document.createElement("tr");
      const heading = document.createElement("th");
      heading.scope = "row";
      heading.textContent = spec.label;
      tr.append(heading);
      for (const text of [textValue(x), textValue(y),
        result.comparable ? signed.format(result.delta) + " " + spec.unit : result.reason]) {
        const td = document.createElement("td");
        td.textContent = text;
        tr.append(td);
      }
      return tr;
    });
    $("rows").replaceChildren(...rows);
    $("status").textContent = count + " paramètre(s) comparable(s) sur " + PARAMETERS.length +
      " · " + archive.count + " analyses archivées · " + parsed.order.length + " prélèvements.";
    $("result").hidden = false;
  }
  for (const select of [before, after]) {
    select.disabled = false;
    select.addEventListener("change", render);
  }
  render();
}).catch(() => {
  $("status").textContent = "Archive non chargée ou non vérifiable. Aucun écart n’a été calculé.";
  $("result").hidden = true;
  before.disabled = true;
  after.disabled = true;
});
