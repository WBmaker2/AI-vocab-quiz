import test from "node:test";
import assert from "node:assert/strict";
import {
  ACCOUNT_CONFIRMATION_TTL_MS,
  clearAccountConfirmation,
  confirmAccount,
  isAccountConfirmed,
} from "./accountConfirmation.js";

function createStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

test("asks for confirmation when nothing was confirmed in this tab", () => {
  assert.equal(isAccountConfirmed("student-a", { storage: createStorage() }), false);
});

test("remembers only the account that was confirmed", () => {
  const storage = createStorage();
  confirmAccount("student-a", { storage });

  assert.equal(isAccountConfirmed("student-a", { storage }), true);
  assert.equal(isAccountConfirmed("student-b", { storage }), false);
  assert.equal(isAccountConfirmed("", { storage }), false);
});

test("asks again after the confirmation expires", () => {
  const storage = createStorage();
  confirmAccount("student-a", { storage, now: 1000 });

  const lastValidTime = 1000 + ACCOUNT_CONFIRMATION_TTL_MS - 1;
  assert.equal(isAccountConfirmed("student-a", { storage, now: lastValidTime }), true);
  assert.equal(isAccountConfirmed("student-a", { storage, now: lastValidTime + 1 }), false);
});

test("forgets the confirmation on request", () => {
  const storage = createStorage();
  confirmAccount("student-a", { storage });
  clearAccountConfirmation({ storage });

  assert.equal(isAccountConfirmed("student-a", { storage }), false);
});

test("asks for confirmation when storage is unavailable or damaged", () => {
  const blocked = () => {
    throw new Error("blocked");
  };
  const storage = { getItem: blocked, setItem: blocked, removeItem: blocked };

  assert.doesNotThrow(() => confirmAccount("student-a", { storage }));
  assert.doesNotThrow(() => clearAccountConfirmation({ storage }));
  assert.equal(isAccountConfirmed("student-a", { storage }), false);
  assert.equal(
    isAccountConfirmed("student-a", { storage: { getItem: () => "{broken" } }),
    false,
  );
});
