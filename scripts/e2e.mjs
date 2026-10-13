// Interaction checks against the built docs, driven through the locally
// installed Google Chrome (no bundled browser). `npm run e2e`.
// Every check proves a no-JS component works by clicking it, with the page's
// own JavaScript disabled, so nothing can cheat.
import { chromium } from "playwright-core";
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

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

check("no page errors", errors.length === 0, errors.join("; "));
await browser.close();
console.log(failures ? `\n${failures} failure(s)` : "\nall e2e checks passed");
process.exit(failures ? 1 : 0);
