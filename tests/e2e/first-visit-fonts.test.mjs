// A cold first visit on a slow link must end in the real typefaces.
//
// WHY. Until 2026-12-04 index.html set `font-display: optional` on the four
// self-hosted faces. optional gives a face a ~100 ms window and no swap period:
// a face that arrives later is downloaded and then ignored for the life of the
// page. So a first visit on a slow link rendered the whole site in the
// metric-matched fallbacks (Georgia, Arial) until a reload served the faces from
// the cache. Nothing caught it: the layout was stable, the faces reported
// "loaded" and every check was green. PR #245 moved to `swap`; this file keeps
// it that way, whatever the next change to fonts, preloads or CSS is.
//
// HOW. A fresh browser context, so no font is cached; every /fonts/*.woff2
// response held back FONT_DELAY_MS; then Chrome is asked which font it actually
// PAINTED, through DevTools (CSS.getPlatformFontsForNode). Two shortcuts that
// look equivalent are not:
//   - document.fonts: under optional it reports the face "loaded" while the
//     page keeps painting the fallback.
//   - getComputedStyle().fontFamily: it returns the declared stack, never the
//     face that was used.
//
// It polls until the real faces are painted, so a passing run is quick, and on
// a failure it reports what WAS painted. It also asserts that the delay caught
// the font requests at all: if the fonts moved out of /fonts/, the route would
// match nothing, the faces would arrive at once, and this would pass on a build
// that has the bug.

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { BASE, openBrowser, pageAt } from "./helpers.mjs";

// optional's window is ~100 ms, so any delay well past it reproduces the bug;
// 800 ms is a slow mobile link and still leaves the run short.
const FONT_DELAY_MS = 800;
const WAIT_MS = 10000;

let browser;

before(async () => {
  browser = await openBrowser();
});

after(async () => {
  await browser?.close();
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The family Chrome painted the most glyphs of, for the first element matching
// `selector`. The fallback faces are local() aliases, so on a miss this names
// the system font behind them (Georgia and Arial on a Mac, whatever fontconfig
// substitutes on Linux). The document is re-read on every call because
// hydration can replace the nodes.
async function paintedFamily(cdp, selector) {
  const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
  const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
  if (!nodeId) return null;
  const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
  if (!fonts.length) return null;
  return fonts.reduce((a, b) => (b.glyphCount > a.glyphCount ? b : a)).familyName;
}

test("a cold first visit with slow fonts ends in Playfair Display and Inter", async () => {
  const { page } = await pageAt(browser, 1280, 900);
  let delayed = 0;
  await page.route("**/fonts/*.woff2", async (route) => {
    delayed += 1;
    await sleep(FONT_DELAY_MS);
    await route.continue();
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");

  try {
    await page.goto(BASE + "/", { waitUntil: "load" });
    const deadline = Date.now() + WAIT_MS;
    let heading = null;
    let body = null;
    for (;;) {
      heading = await paintedFamily(cdp, "h1");
      body = await paintedFamily(cdp, "main p");
      if (heading === "Playfair Display" && /^Inter\b/.test(body ?? "")) break;
      if (Date.now() > deadline) break;
      await sleep(250);
    }

    assert.ok(
      delayed >= 3,
      `expected the 3 preloaded font requests to be held back, saw ${delayed}. ` +
        "If the fonts moved out of /fonts/, update the route above, or this test proves nothing.",
    );
    assert.equal(
      heading,
      "Playfair Display",
      `the h1 was painted in ${heading} ${WAIT_MS} ms after a cold load with fonts ${FONT_DELAY_MS} ms late. ` +
        "A face that arrives late is being ignored: check font-display in index.html (never optional).",
    );
    assert.match(
      body ?? "",
      /^Inter\b/,
      `body text was painted in ${body} ${WAIT_MS} ms after a cold load with fonts ${FONT_DELAY_MS} ms late. ` +
        "A face that arrives late is being ignored: check font-display in index.html (never optional).",
    );
  } finally {
    await page.context().close();
  }
});
