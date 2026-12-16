import { sha256 } from "./sha256.js";

export function base64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function challengeOf(verifier) {
  const bytes = Uint8Array.from(verifier, (char) => char.charCodeAt(0));
  return base64url(sha256(bytes));
}
