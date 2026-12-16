// Run against the local static server. No scores are submitted or real saves used.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function checkChallenge() {
  const origin = "http://127.0.0.1:8765";
  const browser = await chromium.launch({executablePath: process.env.PATROL_CHROMIUM || undefined});
  try {
    const page = await browser.newPage({viewport: {width: 960, height: 540}});
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("response", r => {
      if (r.status() >= 400 && r.url().startsWith(origin)) errors.push(r.url());
    });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {writeText: async text => { window.testLink = text; }},
      });
    });
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname !== "/src/main.js") return route.continue();
      const response = await route.fetch();
      const body = (await response.text()).replace("game.start();", "window.game = game; game.start();");
      await route.fulfill({response, body});
    });
    const waitFor = async state => {
      await page.waitForFunction(name => window.game?.state === name && game.running, state, {timeout: 8000});
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
    };
    const end = async seconds => {
      await page.evaluate(time => { game.survivalTime = time; game.endRun(); }, seconds);
      await waitFor("gameOver");
      await page.waitForFunction(() => !!game.ui.challengeButton);
    };

    await page.goto(origin + "/?mode=nightmare&extra=discard");
    await waitFor("warriorsDen");
    assert.equal(await page.evaluate(() => game.warriorsDen.nightmare), true);
    // Sample the illustration side of the Den, away from the UI. The gold
    // highlights should have loaded even when the link bypasses the menu.
    await page.waitForFunction(() => {
      const ctx = document.querySelector("#game-canvas").getContext("2d");
      const pixels = ctx.getImageData(1024, 200, 745, 550).data;
      let highlights = 0;
      for (let i = 0; i < pixels.length; i += 64) if (pixels[i] > 140) highlights++;
      return highlights > 100;
    }, null, {timeout: 8000, polling: 200});
    await page.keyboard.press("Enter");
    await waitFor("playing");
    await end(131.75);
    await page.mouse.click(675, 389);
    await page.waitForFunction(() => !!game.runSummary.copiedUntil);
    const url = await page.evaluate(() => window.testLink);
    assert.equal(url, origin + "/?mode=nightmare&beat=131");
    await page.goto(url);
    await waitFor("warriorsDen");
    assert.equal(await page.evaluate(() => game.challengeTarget), 131);
    await page.mouse.click(221, 375);
    await waitFor("playing");
    await end(132);
    assert.equal(await page.evaluate(() => game.runSummary.newBest), true);
    assert.equal(await page.evaluate(() => game.ui.gameOverSubmitButton), null);
    await page.mouse.click(480, 446);
    await waitFor("playing");
    assert.equal(await page.evaluate(() => game.nightmare), true);
    await end(55);
    await page.mouse.click(253, 447);
    await waitFor("warriorsDen");
    await page.mouse.click(138, 274);
    await page.waitForFunction(() => !game.warriorsDen.nightmare);
    await page.mouse.click(220, 375);
    await waitFor("playing");
    assert.equal(await page.evaluate(() => game.nightmare), false);
    assert.equal(await page.evaluate(() => game.saveData.nightmareBest.seconds), 132);
    await page.goto(origin + "/?mode=nightmare&beat=-1");
    await waitFor("warriorsDen");
    assert.equal(await page.evaluate(() => game.challengeTarget), null);
    await page.goto(origin);
    await waitFor("menu");
    assert.equal(await page.evaluate(() => game.warriorsDen.nightmare), false);
    assert.deepEqual(errors, []);
    console.log("Nightmare invitation, records, retry, Den and Normal checks passed.");
  } finally {
    await browser.close();
  }
}

checkChallenge().catch(error => { console.error(error); process.exitCode = 1; });
