import test from "node:test";
import assert from "node:assert/strict";
import {
  buildOnDeviceSpeechOptions,
  canOfferOnDeviceRetry,
  downloadOnDeviceSpeechPack,
  forgetOnDevicePreference,
  hasOnDevicePreference,
  isOnDeviceSpeechSupported,
  isOnDeviceUnavailableError,
  prepareOnDeviceSpeech,
  rememberOnDevicePreference,
  shouldOfferOfflineFallback,
} from "./onDeviceSpeech.js";

function createStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

test("detects on-device speech support only when available and install exist", () => {
  assert.equal(isOnDeviceSpeechSupported(null), false);
  assert.equal(isOnDeviceSpeechSupported({}), false);
  assert.equal(isOnDeviceSpeechSupported({ available: () => {} }), false);
  assert.equal(
    isOnDeviceSpeechSupported({ available: () => {}, install: () => {} }),
    true,
  );
});

test("prepares on-device speech by checking availability and installing missing packs", async () => {
  const calls = [];
  const Recognition = {
    available: async (options) => {
      calls.push(["available", options]);
      return calls.filter(([name]) => name === "available").length === 1
        ? "downloadable"
        : "available";
    },
    install: async (options) => {
      calls.push(["install", options]);
      return true;
    },
  };

  assert.equal(await prepareOnDeviceSpeech(Recognition, "en-US", "command"), true);
  assert.deepEqual(calls[0], [
    "available",
    { langs: ["en-US"], processLocally: true, quality: "command" },
  ]);
  assert.deepEqual(calls[1], [
    "install",
    { langs: ["en-US"], processLocally: true, quality: "command" },
  ]);
});

test("does not install when on-device pack is unavailable or already available", async () => {
  let installCalls = 0;
  const unavailable = {
    available: async () => "unavailable",
    install: async () => {
      installCalls += 1;
      return true;
    },
  };
  const available = {
    available: async () => "available",
    install: async () => {
      installCalls += 1;
      return true;
    },
  };

  assert.equal(await prepareOnDeviceSpeech(unavailable, "en-US", "command"), false);
  assert.equal(await prepareOnDeviceSpeech(available, "en-US", "dictation"), true);
  assert.equal(installCalls, 0);
});

test("returns false when install rejects or fails", async () => {
  const rejecting = {
    available: async () => "downloadable",
    install: async () => {
      throw new Error("NotAllowedError");
    },
  };
  const declined = {
    available: async () => "downloadable",
    install: async () => false,
  };

  assert.equal(await prepareOnDeviceSpeech(rejecting, "en-US", "command"), false);
  assert.equal(await prepareOnDeviceSpeech(declined, "en-US", "command"), false);
  assert.equal(await prepareOnDeviceSpeech(null, "en-US", "command"), false);
});

test("builds normalized on-device options", () => {
  assert.deepEqual(buildOnDeviceSpeechOptions("en-US", "dictation"), {
    langs: ["en-US"],
    processLocally: true,
    quality: "dictation",
  });
  assert.equal(buildOnDeviceSpeechOptions("en-US", "unknown").quality, "command");
});

test("classifies on-device errors and recovery offers", () => {
  assert.equal(isOnDeviceUnavailableError("service-not-allowed"), true);
  assert.equal(isOnDeviceUnavailableError("language-not-supported"), true);
  assert.equal(isOnDeviceUnavailableError("network"), true);
  assert.equal(isOnDeviceUnavailableError("no-speech"), false);

  assert.equal(canOfferOnDeviceRetry("speech-recognition-network-error"), true);
  assert.equal(canOfferOnDeviceRetry("speech-recognition-service-unavailable"), true);
  assert.equal(canOfferOnDeviceRetry("speech-recognition-local-unavailable"), false);

  assert.equal(shouldOfferOfflineFallback("speech-recognition-network-error"), true);
  assert.equal(shouldOfferOfflineFallback("speech-recognition-local-unavailable"), true);
  assert.equal(shouldOfferOfflineFallback("no-speech"), false);
});

test("downloads the on-device pack and reports a detailed result", async () => {
  const calls = [];
  const downloadable = {
    available: async (options) => {
      calls.push(["available", options]);
      return "downloadable";
    },
    install: async (options) => {
      calls.push(["install", options]);
      return true;
    },
  };
  const alreadyAvailable = {
    available: async () => "available",
    install: async () => {
      throw new Error("should not install an available pack");
    },
  };
  const declined = {
    available: async () => "downloadable",
    install: async () => false,
  };
  const rejecting = {
    available: async () => "downloadable",
    install: async () => {
      throw new Error("NotAllowedError");
    },
  };
  const unavailable = {
    available: async () => "unavailable",
    install: async () => true,
  };

  assert.deepEqual(
    await downloadOnDeviceSpeechPack(downloadable, "en-US", "command"),
    { status: "installed" },
  );
  assert.deepEqual(calls, [
    ["available", { langs: ["en-US"], processLocally: true, quality: "command" }],
    ["install", { langs: ["en-US"], processLocally: true, quality: "command" }],
  ]);
  assert.deepEqual(
    await downloadOnDeviceSpeechPack(alreadyAvailable, "en-US"),
    { status: "available" },
  );
  assert.deepEqual(
    await downloadOnDeviceSpeechPack(declined, "en-US"),
    { status: "unavailable" },
  );
  assert.deepEqual(
    await downloadOnDeviceSpeechPack(rejecting, "en-US"),
    { status: "failed" },
  );
  assert.deepEqual(
    await downloadOnDeviceSpeechPack(unavailable, "en-US"),
    { status: "unavailable" },
  );
  assert.deepEqual(
    await downloadOnDeviceSpeechPack(null, "en-US"),
    { status: "unsupported" },
  );
});

test("remembers and clears on-device preference per language and quality", () => {
  const storage = createStorage();

  assert.equal(hasOnDevicePreference("en-US", "command", storage), false);
  rememberOnDevicePreference("en-US", "command", storage);
  assert.equal(hasOnDevicePreference("en-US", "command", storage), true);
  assert.equal(hasOnDevicePreference("en-US", "dictation", storage), false);
  forgetOnDevicePreference("en-US", "command", storage);
  assert.equal(hasOnDevicePreference("en-US", "command", storage), false);
});
