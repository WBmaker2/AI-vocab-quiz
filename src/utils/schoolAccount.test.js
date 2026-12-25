import test from "node:test";
import assert from "node:assert/strict";
import { getSignInErrorMessage, isSchoolAccount } from "./schoolAccount.js";

test("accepts a verified school account regardless of letter case", () => {
  assert.equal(
    isSchoolAccount({ email: "student@dc.es.kr", emailVerified: true }),
    true,
  );
  assert.equal(
    isSchoolAccount({ email: "Student@DC.ES.KR", emailVerified: true }),
    true,
  );
});

test("rejects accounts outside the school domain", () => {
  for (const email of [
    "a@gmail.com",
    "a@xdc.es.kr",
    "a@sub.dc.es.kr",
    "a@dc.es.kr.example.com",
    "a@dcxes.kr",
    "@dc.es.kr",
    "",
    null,
  ]) {
    assert.equal(isSchoolAccount({ email, emailVerified: true }), false, email);
  }
});

test("rejects unverified emails and missing users", () => {
  assert.equal(
    isSchoolAccount({ email: "a@dc.es.kr", emailVerified: false }),
    false,
  );
  assert.equal(isSchoolAccount(null), false);
});

test("explains cancelled and blocked sign-in popups", () => {
  assert.match(
    getSignInErrorMessage({ code: "auth/popup-closed-by-user" }),
    /완료되지 않았습니다/,
  );
  assert.match(getSignInErrorMessage({ code: "auth/popup-blocked" }), /팝업/);
  assert.match(
    getSignInErrorMessage({ code: "auth/network-request-failed" }),
    /인터넷/,
  );
  assert.match(getSignInErrorMessage(new Error("boom")), /로그인하지 못했습니다/);
});
