const assert = require("node:assert/strict");
const test = require("node:test");
const R = require("./river-measurements.js");
const data = require("../data/rhone-lyon-2024.json");

test("Rhône archive preserves both parameters across 12 actual samples", () => {
  const a = R.readArchive(data);
  assert.equal(a.order.length, 12);
  assert.equal(data.count, 24);
  assert.equal(a.order[0].date, "2024-01-29");
  assert.equal(a.order.at(-1).date, "2024-12-16");
  assert.equal(a.order[0].rows.get("1302").resultat, 8);
  assert.equal(a.order[0].rows.get("1303").resultat, 370);
});
test("reports a signed absolute pH difference without ratio", () => {
  const { order } = R.readArchive(data);
  assert.deepEqual(R.compareMeasurements(order[0].rows.get("1302"), order[1].rows.get("1302"), R.PARAMETERS[0]),
    { comparable: true, delta: 0.3, reason: null });
});
test("rejects a different method or unit, unqualified values, and the same sample", () => {
  const { order } = R.readArchive(data);
  const [a,b] = order.map(x => x.rows.get("1303"));
  const type = R.PARAMETERS[1];
  for (const altered of [{...b,code_unite:"264"},{...b,code_methode_analyse:"?"},{...b,code_qualification:"2"},
    {...b,resultat:null},{...b,code_statut:"2"},a,undefined]) {
    assert.equal(R.compareMeasurements(a, altered, type).delta, null);
  }
});
test("fails closed on duplicate or unexpected provenance", () => {
  assert.throws(() => R.readArchive({...data,count:25,rows:[...data.rows,data.rows[0]]}), /répété/);
  assert.throws(() => R.readArchive({...data,first:data.first.replace("hubeau.eaufrance.fr","example.org")}), /Source/);
});
