// 관리자 모드 진입 비밀번호는 원문을 저장하지 않고 PBKDF2-SHA256 검증값으로만 관리한다.
const ADMIN_ACCESS_CREDENTIAL = Object.freeze({
  hash: "SHA-256",
  iterations: 600000,
  salt: "67f6fc7a45533bd61a742425b88a2761",
  verifier: "f46a437488cef584fcf7b923ab75e01f5da53986e23807a6629761ec3c68da12",
});

const DERIVED_KEY_BITS = 256;
const textEncoder = new TextEncoder();

function getSubtleCrypto() {
  const subtle = globalThis.crypto?.subtle;

  if (!subtle) {
    throw new Error("이 브라우저에서는 보안 확인 기능을 사용할 수 없습니다.");
  }

  return subtle;
}

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);

  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }

  return bytes;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(left, right) {
  const maxLength = Math.max(left.length, right.length);
  let difference = left.length ^ right.length;

  for (let index = 0; index < maxLength; index += 1) {
    difference |= (left.charCodeAt(index) || 0) ^ (right.charCodeAt(index) || 0);
  }

  return difference === 0;
}

export async function derivePasswordVerifier(
  password,
  { salt, iterations, hash = "SHA-256" },
) {
  const subtle = getSubtleCrypto();
  const keyMaterial = await subtle.importKey(
    "raw",
    textEncoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derivedBits = await subtle.deriveBits(
    {
      name: "PBKDF2",
      hash,
      salt: hexToBytes(salt),
      iterations,
    },
    keyMaterial,
    DERIVED_KEY_BITS,
  );

  return bytesToHex(new Uint8Array(derivedBits));
}

export async function matchesCredential(password, credential = ADMIN_ACCESS_CREDENTIAL) {
  if (typeof password !== "string" || password.length === 0) {
    return false;
  }

  const verifier = await derivePasswordVerifier(password, credential);
  return constantTimeEqual(verifier, credential.verifier);
}

export async function verifyAdminPassword(password) {
  const candidate = typeof password === "string" ? password.trim() : "";
  return matchesCredential(candidate);
}
