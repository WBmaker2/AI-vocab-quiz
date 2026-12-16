import test from "node:test";
import assert from "node:assert/strict";
import { detectBrowserName, isOtherChromiumBrowser } from "./speechBrowser.js";

test("detects Google Chrome and Microsoft Edge separately from other Chromium browsers", () => {
  const chromeUa = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36";
  const edgeUa = `${chromeUa} Edg/149.0.0.0`;
  const whaleUa = `${chromeUa} Whale/4.31.304.15`;
  const operaUa = `${chromeUa} OPR/121.0.0.0`;
  const braveUa = chromeUa;

  assert.equal(detectBrowserName(chromeUa), "chrome");
  assert.equal(detectBrowserName(edgeUa), "edge");
  assert.equal(detectBrowserName(whaleUa), "whale");
  assert.equal(detectBrowserName(operaUa), "opera");
  assert.equal(detectBrowserName(braveUa, { isBrave: true }), "brave");
  assert.equal(isOtherChromiumBrowser("brave"), true);
  assert.equal(isOtherChromiumBrowser("whale"), true);
  assert.equal(isOtherChromiumBrowser("chrome"), false);
  assert.equal(isOtherChromiumBrowser("edge"), false);
});

test("detects Safari and Firefox user agents", () => {
  const safariUa = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";
  const firefoxUa = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:160.0) Gecko/20100101 Firefox/160.0";

  assert.equal(detectBrowserName(safariUa), "safari");
  assert.equal(detectBrowserName(firefoxUa), "firefox");
  assert.equal(detectBrowserName(""), "unknown");
});
