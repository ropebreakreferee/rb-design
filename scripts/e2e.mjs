// Interaction checks against the built docs, driven through the locally
// installed Google Chrome (no bundled browser). `npm run e2e`.
// Every check proves a no-JS component works by clicking it, with the page's
// own JavaScript disabled, so nothing can cheat.
import { chromium } from "playwright-core";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const site = `file://${root}/docs/site`;
const chrome = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find(existsSync);
if (!chrome) {
  console.log("no Chrome found — skipping e2e");
  process.exit(0);
}

let failures = 0;
const check = (name, ok, detail = "") => {
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name}${!ok && detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
};

const browser = await chromium.launch({ executablePath: chrome, headless: true });
const ctx = await browser.newContext({
  javaScriptEnabled: false,
  viewport: { width: 1280, height: 900 },
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

const overflow = async () =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const isOpen = (sel) =>
  page.evaluate((s) => document.querySelector(s)?.matches(":popover-open"), sel);
const visible = (sel) => page.locator(sel).first().isVisible();

console.log("layout");
for (const [w, url] of [
  [1280, "/index.html"],
  [420, "/index.html"],
  [420, "/components/modal.html"],
  [420, "/components/navbar.html"],
  [820, "/utilities/spacing.html"],
  [1280, "/components/calendar.html"],
  [820, "/components/calendar.html"],
  [390, "/components/calendar.html"],
]) {
  await page.setViewportSize({ width: w, height: 900 });
  await page.goto(`${site}${url}`);
  check(
    `no horizontal overflow at ${w}px: ${url}`,
    (await overflow()) <= 0,
    `${await overflow()}px`,
  );
}
await page.setViewportSize({ width: 1280, height: 900 });

console.log("color mode toggle");
await page.goto(`${site}/customize/color-modes.html`);
const bodyBg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
await page.click('label[for="docs-cm-dark"]');
check("dark radio forces dark", (await bodyBg()) === "rgb(10, 27, 61)", await bodyBg());
await page.click('label[for="docs-cm-light"]');
check("light radio forces light", (await bodyBg()) === "rgb(244, 236, 216)", await bodyBg());
await page.emulateMedia({ colorScheme: "dark" });
check("light radio overrides OS dark", (await bodyBg()) === "rgb(244, 236, 216)", await bodyBg());
await page.click('label[for="docs-cm-auto"]');
check("auto follows OS dark", (await bodyBg()) === "rgb(10, 27, 61)", await bodyBg());
await page.emulateMedia({ colorScheme: "light" });
check("auto follows OS light", (await bodyBg()) === "rgb(244, 236, 216)", await bodyBg());

console.log("modal");
await page.goto(`${site}/components/modal.html`);
await page.click('button[popovertarget="modal-demo"]');
await page.waitForTimeout(300);
await page.screenshot({ path: "/tmp/rbshots/e2e-modal.png" });
check("popover modal opens", await isOpen("#modal-demo"));
check("modal dialog visible", await visible("#modal-demo .modal-content"));
await page.keyboard.press("Escape");
check("Escape closes modal", !(await isOpen("#modal-demo")));
await page.click('button[popovertarget="modal-demo"]');
await page.mouse.click(5, 5);
check("light-dismiss closes modal", !(await isOpen("#modal-demo")));
await page.goto(`${site}/components/modal.html#modal-target`);
check(":target modal visible", await visible("#modal-target .modal-content"));

console.log("dropdown");
await page.goto(`${site}/components/dropdowns.html`);
const dd = page.locator("details.dropdown").first();
await dd.locator("summary").click();
check("<details> dropdown opens", await dd.evaluate((d) => d.open));
check("menu visible", await dd.locator(".dropdown-menu").isVisible());
await dd.locator("summary").click();
check("<details> dropdown closes", !(await dd.evaluate((d) => d.open)));
const popTrigger = page.locator("button.dropdown-toggle[popovertarget]").first();
if (await popTrigger.count()) {
  const id = await popTrigger.getAttribute("popovertarget");
  await popTrigger.click();
  check("popover dropdown opens", await isOpen(`#${id}`));
  await page.mouse.click(5, 5);
  check("popover dropdown light-dismisses", !(await isOpen(`#${id}`)));
}

console.log("tabs");
await page.goto(`${site}/components/navs-tabs.html`);
const tabs = page.locator(".tabs").first();
const panes = tabs.locator(":scope > .tab-content > .tab-pane");
const labels = tabs.locator(":scope > .nav > .nav-item > label.nav-link");
check("first pane shown initially", await panes.nth(0).isVisible());
check("second pane hidden initially", !(await panes.nth(1).isVisible()));
await labels.nth(1).click();
check("clicking second tab shows second pane", await panes.nth(1).isVisible());
check("first pane hidden after switch", !(await panes.nth(0).isVisible()));
await labels.nth(1).focus();
await page.keyboard.press("ArrowRight");
check("arrow key moves to third pane", await panes.nth(2).isVisible());

console.log("accordion");
await page.goto(`${site}/components/accordion.html`);
const acc = page.locator(".accordion").first();
const items = acc.locator("details.accordion-item");
const openCount = async () => items.evaluateAll((els) => els.filter((e) => e.open).length);
await items.nth(1).locator("summary").click();
check(
  "exclusive accordion keeps exactly one open",
  (await openCount()) === 1,
  `${await openCount()} open`,
);
check("second item is the open one", await items.nth(1).evaluate((d) => d.open));

console.log("offcanvas");
await page.goto(`${site}/components/offcanvas.html`);
const ocBtn = page.locator(".docs-content button[popovertarget^='offcanvas']").first();
const ocId = await ocBtn.getAttribute("popovertarget");
await ocBtn.click();
await page.waitForTimeout(400);
check("offcanvas opens", await isOpen(`#${ocId}`));
check("offcanvas visible", await visible(`#${ocId} .offcanvas-body`));
await page.screenshot({ path: "/tmp/rbshots/e2e-offcanvas.png" });
const ocBox = await page.locator(`#${ocId}`).boundingBox();
check(
  "offcanvas panel on screen",
  ocBox && ocBox.x >= 0 && ocBox.x < 1280 && ocBox.width > 100,
  JSON.stringify(ocBox),
);
await page.keyboard.press("Escape");
check("Escape closes offcanvas", !(await isOpen(`#${ocId}`)));

console.log("navbar");
await page.setViewportSize({ width: 420, height: 900 });
await page.goto(`${site}/components/navbar.html`);
const nav = page
  .locator("nav.navbar")
  .filter({ has: page.locator(".navbar-toggler-check") })
  .first();
const collapse = nav.locator(".navbar-collapse").first();
check("navbar collapsed on phone", !(await collapse.isVisible()));
await nav.locator("label.navbar-toggler").first().click();
check("toggler expands navbar", await collapse.isVisible());
await page.setViewportSize({ width: 1280, height: 900 });

console.log("alert");
await page.goto(`${site}/components/alerts.html`);
const alert = page.locator("dialog.alert").first();
check("dismissible alert visible", await alert.isVisible());
await alert.locator("form[method=dialog] button").click();
check("form method=dialog dismisses alert", !(await alert.isVisible()));

console.log("toast");
await page.goto(`${site}/components/toasts.html`);
const toastBtn = page.locator('.docs-content button[popovertargetaction="show"]').first();
const toastId = await toastBtn.getAttribute("popovertarget");
await toastBtn.click();
check("toast shows", await isOpen(`#${toastId}`));
await page.locator(`#${toastId} [popovertargetaction="hide"]`).first().click();
check("toast close button hides", !(await isOpen(`#${toastId}`)));

console.log("tooltip");
await page.goto(`${site}/components/tooltips.html`);
const tip = page.locator('[data-bs-toggle="tooltip"]').first();
const tipOpacity = () => tip.evaluate((el) => getComputedStyle(el, "::after").opacity);
check("tooltip hidden at rest", (await tipOpacity()) === "0");
await tip.hover();
await page.waitForTimeout(250);
check("tooltip shows on hover", (await tipOpacity()) !== "0");

console.log("popover");
await page.goto(`${site}/components/popovers.html`);
const popId = await page.evaluate(() => {
  for (const b of document.querySelectorAll(".docs-content button[popovertarget]")) {
    const t = document.getElementById(b.getAttribute("popovertarget"));
    if (t && t.classList.contains("popover") && (t.dataset.bsPlacement ?? "top") === "top")
      return t.id;
  }
  return null;
});
const popTrig = page.locator(`button[popovertarget="${popId}"]`).first();
await popTrig.click();
await page.waitForTimeout(200);
check("popover opens", await isOpen(`#${popId}`));
await page.screenshot({ path: "/tmp/rbshots/e2e-popover.png" });
const near = await page.evaluate(
  ([b, p]) => {
    const r1 = document.querySelector(b).getBoundingClientRect();
    const r2 = document.getElementById(p).getBoundingClientRect();
    const dx = Math.abs(r1.x + r1.width / 2 - (r2.x + r2.width / 2));
    const dy = Math.min(Math.abs(r1.top - r2.bottom), Math.abs(r2.top - r1.bottom));
    return { dx, dy, supportsAnchor: CSS.supports("position-area: top") };
  },
  [`button[popovertarget="${popId}"]`, popId],
);
check(
  "popover anchored to its button (where anchor positioning exists)",
  !near.supportsAnchor || (near.dx < 40 && near.dy < 24),
  JSON.stringify(near),
);

console.log("validation");
await page.goto(`${site}/forms/validation.html`);
const req = page.locator("form input[required]").first();
await req.fill("x");
await req.fill("");
await req.blur();
const invalidColor = await req.evaluate((el) => el.matches(":user-invalid"));
check(":user-invalid fires after interaction", invalidColor);

console.log("carousel");
await page.goto(`${site}/components/carousel.html`);
const track = page.locator(".carousel-inner").first();
const snap = await track.evaluate((el) => getComputedStyle(el).scrollSnapType);
check("carousel track snaps", /mandatory/.test(snap), snap);

console.log("calendar");
await page.goto(`${site}/components/calendar.html`);
const cal = page.locator(".docs-example .calendar").first();
const shown = (v) => cal.locator(`.calendar-view[data-calendar-view="${v}"]`).isVisible();
check("month view shown initially", (await shown("month")) && !(await shown("week")));
for (const v of ["week", "day", "agenda", "month"]) {
  await cal.locator(`label[for="calendar-demo-view-${v}"]`).click();
  const others = ["month", "week", "day", "agenda"].filter((o) => o !== v);
  const hidden = await Promise.all(others.map(shown));
  check(`view switch shows only ${v}`, (await shown(v)) && !hidden.some(Boolean));
}
check(
  "toolbar title follows the view",
  (await cal.locator(".calendar-title:visible").allTextContents()).join() === "October 2026",
);
const ev = cal.locator(".calendar-month .calendar-event-danger").first();
check("medical event visible", await ev.isVisible());
await cal.locator('label[for="calendar-demo-filter-danger"]').click();
check("unchecking a filter hides its events", !(await ev.isVisible()));
await cal.locator('label[for="calendar-demo-filter-danger"]').click();
check("re-checking shows them again", await ev.isVisible());
const chip = cal.locator(".calendar-month button.calendar-event[popovertarget]").first();
const chipPop = await chip.getAttribute("popovertarget");
check("closed event popover is hidden", !(await page.locator(`#${chipPop}`).isVisible()));
await chip.click();
check("event chip opens its popover", await isOpen(`#${chipPop}`));
await page.keyboard.press("Escape");
const timed = cal
  .locator(".calendar-view[data-calendar-view=week] .calendar-column > .calendar-event")
  .first();
await cal.locator('label[for="calendar-demo-view-week"]').click();
const geo = await timed.evaluate((el) => {
  const col = el.parentElement.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const hour = parseFloat(getComputedStyle(el).getPropertyValue("--bs-calendar-hour-height")) * 16;
  const s = +getComputedStyle(el).getPropertyValue("--bs-calendar-start");
  const e = +getComputedStyle(el).getPropertyValue("--bs-calendar-end");
  const ds = +getComputedStyle(el).getPropertyValue("--bs-calendar-day-start");
  return { top: r.top - col.top, want: (s - ds) * hour, h: r.height, wantH: (e - s) * hour };
});
check(
  "timed event placed by start/end hours",
  Math.abs(geo.top - geo.want) < 3 && Math.abs(geo.h - geo.wantH) < 4,
  JSON.stringify(geo),
);
await page.setViewportSize({ width: 390, height: 900 });
await cal.locator('label[for="calendar-demo-view-month"]').click();
const targets = await cal
  .locator(".calendar-month .calendar-events > :is(.calendar-event, .calendar-more)")
  .evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { w: Math.round(r.width * 100) / 100, h: Math.round(r.height * 100) / 100 };
    }),
  );
const undersized = targets.filter((t) => t.w < 24 || t.h < 24);
check(
  "narrow month chips are at least 24×24",
  targets.length > 0 && undersized.length === 0,
  JSON.stringify(undersized.slice(0, 4)),
);
check(
  "narrow month chips are 44px tall",
  targets.length > 0 && targets.every((t) => t.h >= 44 - 0.5),
  JSON.stringify(targets.slice(0, 3)),
);
await cal.locator('label[for="calendar-demo-view-week"]').click();
const grid = cal.locator(".calendar-view[data-calendar-view=week] .calendar-timegrid");
const sx = await grid.evaluate((el) => [
  el.scrollWidth > el.clientWidth,
  getComputedStyle(el).scrollSnapType,
]);
check(
  "narrow week scrolls sideways and snaps",
  sx[0] && /mandatory/.test(sx[1]),
  JSON.stringify(sx),
);
await page.setViewportSize({ width: 1280, height: 900 });

console.log("citations");
await page.goto(`${site}/components/citations.html`);
const citeBtn = page.locator('button.cite-marker[popovertarget="cite-demo-2"]');
check("multi-source marker shows its count", (await citeBtn.innerText()).trim() === "3");
check("marker has an accessible name", (await citeBtn.getAttribute("aria-label")) === "3 sources");
check("citation list hidden at rest", !(await page.locator("#cite-demo-2").isVisible()));
await citeBtn.click();
check("marker opens the source list", await isOpen("#cite-demo-2"));
check(
  "every source is a link",
  (await page.locator("#cite-demo-2 .cite-item a.cite-source").count()) === 3,
);
const hit = await page
  .locator('button.cite-marker[popovertarget="cite-demo-1"]')
  .evaluate((el) => getComputedStyle(el, "::after").width);
check("marker hit area is at least 24px", parseFloat(hit) >= 24, hit);
await page.keyboard.press("Escape");
check("Escape closes the source list", !(await isOpen("#cite-demo-2")));
check("focus returns to the marker", await citeBtn.evaluate((el) => el === document.activeElement));
const headingFont = await page
  .locator("#cite-demo-h")
  .evaluate((el) => [getComputedStyle(el).textTransform, getComputedStyle(el).fontSize]);
check(
  "list resets heading caps and size",
  headingFont[0] === "none" && headingFont[1] === "14px",
  headingFont.join(),
);
await page.setViewportSize({ width: 390, height: 800 });
await citeBtn.click();
await page.waitForTimeout(400); // let the slide-in finish
const sheet = await page.locator("#cite-demo-2").boundingBox();
check(
  "phones get a bottom sheet",
  sheet && sheet.x === 0 && sheet.width === 390 && Math.round(sheet.y + sheet.height) === 800,
  JSON.stringify(sheet),
);
await page.keyboard.press("Escape");
await page.setViewportSize({ width: 1280, height: 900 });
await page.emulateMedia({ media: "print" });
check(
  "print shows sources inline",
  await page.locator("#cite-demo-2 .cite-source").first().isVisible(),
);
check("print hides the marker", !(await citeBtn.isVisible()));
await page.emulateMedia({ media: "screen" });

console.log("conflict marker");
const markerOnLastLine = async (width) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`${site}/components/cited-values.html`);
  return page.evaluate(() => {
    const value = document.querySelector("#cited-wrap-a");
    const cite = value.querySelector(".cite");
    const marker = value.querySelector(".cite-marker");
    const range = document.createRange();
    range.setStart(value, 0);
    range.setEndBefore(cite);
    const rects = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
    const last = rects[rects.length - 1];
    const m = marker.getBoundingClientRect();
    const overlap = Math.min(last.bottom, m.bottom) - Math.max(last.top, m.top);
    return {
      lines: rects.length,
      overlap,
      markerTop: m.top,
      lastBottom: last.bottom,
      markerLeft: m.left,
      lastLeft: last.left,
    };
  });
};
for (const width of [1280, 390]) {
  const line = await markerOnLastLine(width);
  check(`conflict title wraps at ${width}px`, line.lines >= 2, JSON.stringify(line));
  check(
    `marker stays on the last line at ${width}px`,
    line.overlap > 4 && line.markerTop < line.lastBottom - 1,
    JSON.stringify(line),
  );
}
await page.setViewportSize({ width: 1280, height: 900 });

console.log("chip contrast");
{
  const axeContext = await browser.newContext({
    javaScriptEnabled: true,
    viewport: { width: 1280, height: 900 },
  });
  const axePage = await axeContext.newPage();
  const runAxe = async (include) => {
    return axePage.evaluate(async (inc) => {
      const result = await window.axe.run(
        { include: [inc] },
        { runOnly: { type: "rule", values: ["color-contrast"] } },
      );
      const nodes = (list) =>
        list.flatMap((v) =>
          v.nodes.map((n) => `${v.id}: ${n.target.join(" ")} — ${n.failureSummary || ""}`.trim()),
        );
      return { violations: nodes(result.violations), incomplete: nodes(result.incomplete) };
    }, include);
  };
  await axePage.goto(`${site}/components/calendar.html`);
  await axePage.addScriptTag({ content: axeSource });
  for (const theme of ["light", "dark"]) {
    await axePage.evaluate((t) => document.documentElement.setAttribute("data-bs-theme", t), theme);
    const meta = await runAxe("#chip-meta");
    check(
      `axe contrast on every chip meta (${theme})`,
      meta.violations.length === 0 && meta.incomplete.length === 0,
      [...meta.violations, ...meta.incomplete].slice(0, 6).join(" | "),
    );
  }
  await axePage.evaluate(() => document.documentElement.setAttribute("data-bs-theme", "light"));
  await axePage.locator('label[for="calendar-demo-view-week"]').click();
  const week = await runAxe(
    ".calendar-view[data-calendar-view=week] .calendar-event:not(.is-past):not(.is-cancelled) .calendar-event-meta",
  );
  check(
    "axe contrast on week-grid meta",
    week.violations.length === 0 && week.incomplete.length === 0,
    [...week.violations, ...week.incomplete].slice(0, 6).join(" | "),
  );
  await axePage.locator('label[for="calendar-demo-view-day"]').click();
  const day = await runAxe(
    ".calendar-view[data-calendar-view=day] .calendar-event:not(.is-past):not(.is-cancelled) .calendar-event-meta",
  );
  check(
    "axe contrast on day-grid meta",
    day.violations.length === 0 && day.incomplete.length === 0,
    [...day.violations, ...day.incomplete].slice(0, 6).join(" | "),
  );
  await axePage.setViewportSize({ width: 390, height: 900 });
  await axePage.locator('label[for="calendar-demo-view-month"]').click();
  const taps = await axePage.evaluate(async () => {
    const result = await window.axe.run(
      { include: [[".docs-example .calendar .calendar-month"]] },
      {
        runOnly: { type: "rule", values: ["target-size"] },
        rules: { "target-size": { enabled: true } },
      },
    );
    return result.violations.flatMap((v) => v.nodes.map((n) => n.target.join(" ")));
  });
  check(
    "axe target-size on the month grid at 390",
    taps.length === 0,
    taps.slice(0, 8).join(" | "),
  );
  await axeContext.close();
}

console.log("popover hygiene");
await page.goto(`${site}/components/popovers.html`);
check("closed popovers are display:none", !(await page.locator("#popovers-demo").isVisible()));

check("no page errors", errors.length === 0, errors.join("; "));
await browser.close();
console.log(failures ? `\n${failures} failure(s)` : "\nall e2e checks passed");
process.exit(failures ? 1 : 0);
