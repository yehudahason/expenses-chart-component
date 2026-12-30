import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getChartData, loadChartData } from "../js/chart-data.js";

const data = JSON.parse(await readFile(new URL("../data.json", import.meta.url)));

test("scales the seven amounts proportionally and highlights the highest", () => {
  const bars = getChartData(data);
  assert.equal(bars.length, 7);
  assert.equal(bars[0].dayName, "Monday");
  assert.equal(bars[0].formattedAmount, "$17.45");
  assert.equal(bars[0].height, (17.45 / 52.36) * 150);
  assert.equal(bars[2].height, 150);
  assert.deepEqual(bars.filter((bar) => bar.isMax).map((bar) => bar.day), ["wed"]);
});

test("formats money to two decimal places and handles ties and zero spending", () => {
  const tied = data.map((entry) => ({ ...entry, amount: 12 }));
  const zero = data.map((entry) => ({ ...entry, amount: 0 }));

  assert.ok(getChartData(tied).every((bar) => bar.height === 150 && bar.isMax));
  assert.ok(getChartData(tied).every((bar) => bar.formattedAmount === "$12.00"));
  assert.ok(getChartData(zero).every((bar) => bar.height === 0 && bar.formattedAmount === "$0.00"));
});

test("rejects invalid or incomplete weekly data", () => {
  for (const invalid of [
    null,
    [],
    data.slice(1),
    [data[0], ...data.slice(0, 6)],
    [{ day: "invalid", amount: 10 }, ...data.slice(1)],
    [{ day: "mon", amount: -1 }, ...data.slice(1)],
    [{ day: "mon", amount: NaN }, ...data.slice(1)],
    [{ day: "mon", amount: "10" }, ...data.slice(1)],
  ]) {
    assert.throws(() => getChartData(invalid), /Invalid weekly spending data/);
  }
});

test("loads data and rejects unsuccessful HTTP responses", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    new Response(JSON.stringify(data), { status: 200 }),
  );
  assert.equal((await loadChartData()).length, 7);
  assert.equal(new URL(fetchMock.mock.calls[0].arguments[0]).pathname.endsWith("/data.json"), true);

  fetchMock.mock.mockImplementation(async () => new Response(null, { status: 404 }));
  await assert.rejects(loadChartData(), /HTTP 404/);
});
