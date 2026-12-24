import test from "node:test";
import assert from "node:assert/strict";
import {
  derivePasswordVerifier,
  matchesCredential,
  verifyAdminPassword,
} from "./adminAccess.js";

// 테스트 전용 자격 증명 (실제 관리자 비밀번호 아님)
const TEST_CREDENTIAL = {
  hash: "SHA-256",
  iterations: 4096,
  salt: "73616c74",
  verifier: "c5e478d59288c841aa530db6845c4c8d962893a001ce4e11a4963873aa98134a",
};

test("derivePasswordVerifier matches PBKDF2-HMAC-SHA256 reference vectors", async () => {
  assert.equal(
    await derivePasswordVerifier("password", { salt: "73616c74", iterations: 1 }),
    "120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b",
  );
  assert.equal(
    await derivePasswordVerifier("password", { salt: "73616c74", iterations: 2 }),
    "ae4d0c95af6b46d32d0adff928f06dd02a303f8ef3c251dfd6e2d85a95474c43",
  );
  assert.equal(await derivePasswordVerifier("password", TEST_CREDENTIAL), TEST_CREDENTIAL.verifier);
});

test("matchesCredential accepts only the exact passphrase", async () => {
  assert.equal(await matchesCredential("password", TEST_CREDENTIAL), true);
  assert.equal(await matchesCredential("Password", TEST_CREDENTIAL), false);
  assert.equal(await matchesCredential("password ", TEST_CREDENTIAL), false);
  assert.equal(await matchesCredential("", TEST_CREDENTIAL), false);
  assert.equal(await matchesCredential(undefined, TEST_CREDENTIAL), false);
});

test("verifyAdminPassword rejects empty and incorrect input", async () => {
  assert.equal(await verifyAdminPassword(""), false);
  assert.equal(await verifyAdminPassword("   "), false);
  assert.equal(await verifyAdminPassword(null), false);
  assert.equal(await verifyAdminPassword("not-the-admin-passphrase"), false);
});
