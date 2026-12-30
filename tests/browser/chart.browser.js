import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import axe from "axe-core";

const root = fileURLToPath(new URL("../../", import.meta.url));
const base = "http://expenses.test/expenses-chart-component/";
let browser;

before(async () => {
  browser = await chromium.launch({
    ...(process.env.CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.CHROMIUM_EXECUTABLE }
      : {}),
  });
});

after(async () => {
  await browser?.close();
});

async function open(t, { failData = false, ...options } = {}) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    ...options,
  });
  t.after(() => page.close());
  page.setDefaultTimeout(5000);

  // Exercise the static site under the same subpath used by GitHub Pages.
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (!url.startsWith(base)) return route.abort();
    const relative = new URL(url).pathname.slice(new URL(base).pathname.length);
    if (failData && relative === "data.json") {
      return route.fulfill({ status: 503, body: "Unavailable" });
    }

    const path = resolve(root, relative || "index.html");
    if (!path.startsWith(resolve(root) + sep) || !existsSync(path)) {
      return route.fulfill({ status: 404, body: "Not found" });
    }

    return route.fulfill({ path });
  });

  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function visibleTooltip(page) {
  const values = await page.locator(".bar-col.is-visible .bar-tooltip").allTextContents();
  assert.ok(values.length <= 1, "Only one tooltip should be visible at a time");
  return values[0] ?? null;
}

async function isFocused(locator) {
  return locator.evaluate((element) => element === document.activeElement);
}

test("all daily values are named, accurately displayed, and keyboard accessible", async (t) => {
  const page = await open(t);
  const bars = page.getByRole("list", { name: "Daily spending" });
  const buttons = bars.getByRole("button");
  await buttons.last().waitFor();
  const names = [
    "Monday: $17.45",
    "Tuesday: $34.91",
    "Wednesday: $52.36, highest spending",
    "Thursday: $31.07",
    "Friday: $23.39",
    "Saturday: $43.28",
    "Sunday: $25.48",
  ];
  const values = ["$17.45", "$34.91", "$52.36", "$31.07", "$23.39", "$43.28", "$25.48"];

  assert.equal(await buttons.count(), 7);
  assert.equal(await page.locator(".bar.active").count(), 1);
  assert.equal(await page.locator(".bar.active").evaluate((el) => el.offsetHeight), 150);

  for (let i = 0; i < names.length; i++) {
    const button = page.getByRole("button", { name: names[i], exact: true });
    await page.keyboard.press("Tab");
    assert.ok(await isFocused(button));
    assert.equal(await visibleTooltip(page), values[i]);
    const tooltipStyle = await page.locator(".bar-col.is-visible .bar-tooltip").evaluate((el) => {
      const style = getComputedStyle(el);
      return { opacity: style.opacity, visibility: style.visibility };
    });
    assert.deepEqual(tooltipStyle, { opacity: "1", visibility: "visible" });
    assert.equal(await button.evaluate((el) => getComputedStyle(el).outlineStyle), "solid");
  }

  await page.keyboard.press("Escape");
  assert.equal(await visibleTooltip(page), null);
  assert.ok(await isFocused(buttons.last()));
  await page.keyboard.press("Enter");
  assert.equal(await visibleTooltip(page), "$25.48");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Space");
  assert.equal(await visibleTooltip(page), "$25.48");

  await page.keyboard.press("Tab");
  assert.ok(await isFocused(page.getByRole("link", { name: /Yehuda Hason/ })));
  assert.equal(await visibleTooltip(page), null);
  await page.keyboard.press("Shift+Tab");
  assert.ok(await isFocused(buttons.last()));
  assert.equal(await visibleTooltip(page), "$25.48");
});

test("mouse tooltips remain hoverable and Escape dismisses without moving the pointer", async (t) => {
  const page = await open(t);
  const first = page.getByRole("button", { name: "Monday: $17.45" });
  await first.hover();
  assert.equal(await visibleTooltip(page), "$17.45");

  const tooltip = page.locator(".bar-col.is-visible .bar-tooltip");
  const barBox = await first.boundingBox();
  const tipBox = await tooltip.boundingBox();
  await page.mouse.move(barBox.x + barBox.width / 2, barBox.y + 4);
  await page.mouse.move(tipBox.x + tipBox.width / 2, tipBox.y + tipBox.height / 2, { steps: 12 });
  assert.equal(await visibleTooltip(page), "$17.45");

  await page.keyboard.press("Escape");
  assert.equal(await visibleTooltip(page), null);
  await page.getByRole("button", { name: "Tuesday: $34.91" }).hover();
  assert.equal(await visibleTooltip(page), "$34.91");
  await page.getByRole("heading", { name: "Spending – Last 7 days" }).hover();
  assert.equal(await visibleTooltip(page), null);
});

test("touch users can reveal day values and dismiss by tapping outside", async (t) => {
  const page = await open(t, { hasTouch: true, isMobile: true, viewport: { width: 375, height: 812 } });
  await page.getByRole("button", { name: "Monday: $17.45" }).tap();
  assert.equal(await visibleTooltip(page), "$17.45");
  await page.getByRole("button", { name: "Sunday: $25.48" }).tap();
  assert.equal(await visibleTooltip(page), "$25.48");
  await page.getByRole("heading", { name: "Spending – Last 7 days" }).tap();
  assert.equal(await visibleTooltip(page), null);
});

test("chart fits mobile, tablet and desktop; all bar buttons meet the 24px target size", async (t) => {
  const page = await open(t);
  await page.getByRole("button", { name: "Monday: $17.45" }).waitFor();
  for (const width of [320, 375, 580, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `overflow at ${width}px`);
    const sizes = await page.locator(".bar-control").evaluateAll((elements) =>
      elements.map((el) => ({ width: el.offsetWidth, height: el.offsetHeight })),
    );
    assert.ok(sizes.every((size) => size.width >= 24 && size.height >= 24), `small target at ${width}px`);
  }
  assert.equal(await page.evaluate(() => document.fonts.check('700 24px "DM Sans"')), true);
});

test("failed data requests display accessible feedback and no empty chart", async (t) => {
  const page = await open(t, { failData: true });
  await page.getByText(/Spending data could not be loaded/).waitFor();
  assert.match(await page.getByRole("status").textContent(), /reload the page/);
  assert.equal(await page.locator("#bars").isVisible(), false);
  assert.equal(await page.locator("#bars").getAttribute("aria-busy"), "false");
  assert.equal(await page.getByText("$478.33").isVisible(), true);
});

test("without JavaScript, the chart explains why it is unavailable", async (t) => {
  const page = await open(t, { javaScriptEnabled: false });
  // Text locators skip noscript contents; inspect the actual rendered fallback.
  const fallback = page.locator("noscript > .chart-status");
  assert.equal(await fallback.isVisible(), true);
  assert.equal(await fallback.textContent(), "Enable JavaScript to view the spending chart.");
  assert.equal(await page.locator("#bars").isVisible(), false);
  assert.equal(await page.getByText("$921.48").isVisible(), true);
});

test("reduced-motion and forced-colors modes retain meaningful controls", async (t) => {
  const page = await open(t, { reducedMotion: "reduce", forcedColors: "active" });
  const first = page.getByRole("button", { name: "Monday: $17.45" });
  await first.waitFor();
  await page.keyboard.press("Tab");
  assert.equal(await visibleTooltip(page), "$17.45");
  assert.equal(await first.locator(".bar").evaluate((el) => getComputedStyle(el).transitionDuration), "0s");
  assert.equal(await first.locator(".bar").evaluate((el) => getComputedStyle(el).borderStyle), "solid");
  assert.equal(await first.evaluate((el) => getComputedStyle(el).outlineStyle), "solid");
});

test("no automated WCAG A/AA violations on desktop, mobile, keyboard focus, or error state", async (t) => {
  const page = await open(t);
  await page.getByRole("button", { name: "Monday: $17.45" }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  const failed = await open(t, { failData: true });
  await failed.getByText(/Spending data could not be loaded/).waitFor();

  async function audit(target) {
    await target.addScriptTag({ content: axe.source });
    const result = await target.evaluate(() =>
      window.axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } }),
    );
    assert.deepEqual(result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) })), []);
  }

  await audit(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.keyboard.press("Tab");
  await audit(page);
  await audit(failed);
});
