import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";

const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const MAX_PASSWORD_BYTES = 1024;
const SCRYPT_OPTIONS = {
  N: 32_768,
  r: 8,
  p: 1,
  maxmem: 64 * 1024 * 1024,
};
const DUMMY_SALT = Buffer.alloc(SALT_LENGTH, 0x5a);

function deriveKey(password: Buffer, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, KEY_LENGTH, SCRYPT_OPTIONS, (error, key) => {
      password.fill(0);

      if (error) {
        reject(error);
        return;
      }

      resolve(key);
    });
  });
}

function parsePasswordHash(value: string) {
  const match =
    /^scrypt\$(\d+)\$(\d+)\$(\d+)\$([A-Za-z0-9_-]+)\$([A-Za-z0-9_-]+)$/.exec(
      value,
    );

  if (
    !match ||
    match[1] !== "32768" ||
    match[2] !== "8" ||
    match[3] !== "1"
  ) {
    return null;
  }

  const salt = Buffer.from(match[4]!, "base64url");
  const hash = Buffer.from(match[5]!, "base64url");

  if (
    salt.length !== SALT_LENGTH ||
    hash.length !== KEY_LENGTH ||
    salt.toString("base64url") !== match[4] ||
    hash.toString("base64url") !== match[5]
  ) {
    salt.fill(0);
    hash.fill(0);
    return null;
  }

  return { salt, hash };
}

export async function hashPassword(password: string | Buffer): Promise<string> {
  const passwordBytes =
    typeof password === "string" ? Buffer.from(password, "utf8") : Buffer.from(password);

  if (passwordBytes.length === 0 || passwordBytes.length > MAX_PASSWORD_BYTES) {
    passwordBytes.fill(0);
    throw new Error("Password length is outside the supported range.");
  }

  const salt = randomBytes(SALT_LENGTH);
  const hash = await deriveKey(passwordBytes, salt);

  try {
    return `scrypt$32768$8$1$${salt.toString("base64url")}$${hash.toString("base64url")}`;
  } finally {
    salt.fill(0);
    hash.fill(0);
  }
}

export async function verifyPassword(
  password: string,
  encodedHash: string | null,
): Promise<boolean> {
  const passwordBytes = Buffer.from(password, "utf8");

  if (passwordBytes.length > MAX_PASSWORD_BYTES) {
    passwordBytes.fill(0);
    return false;
  }

  const parsed = encodedHash ? parsePasswordHash(encodedHash) : null;

  if (!parsed) {
    const dummyHash = await deriveKey(passwordBytes, DUMMY_SALT);
    dummyHash.fill(0);
    return false;
  }

  const candidate = await deriveKey(passwordBytes, parsed.salt);

  try {
    return timingSafeEqual(candidate, parsed.hash);
  } finally {
    candidate.fill(0);
    parsed.hash.fill(0);
    parsed.salt.fill(0);
  }
}
