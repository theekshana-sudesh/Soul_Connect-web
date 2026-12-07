// AES-256-GCM encryption utility for sensitive free-text fields (mood notes, appointment reasons).
// Stores encrypted values as "ivHex:authTagHex:cipherTextHex" so every record has a unique random IV.

const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';

function getKeyBuffer() {
  const hexKey = process.env.ENCRYPTION_KEY;
  if (!hexKey || !/^[0-9a-fA-F]{64}$/.test(hexKey)) {
    throw new Error('ENCRYPTION_KEY must be a 64-character hex string (32 bytes) in .env');
  }
  return Buffer.from(hexKey, 'hex');
}

function encryptText(plainText) {
  if (plainText === undefined || plainText === null) return null;
  const trimmed = String(plainText).trim();
  if (!trimmed) return null;

  const key = getKeyBuffer();
  const iv = crypto.randomBytes(12); // Recommended 96-bit IV for GCM
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(trimmed, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptText(payload) {
  if (!payload) return null;
  const parts = String(payload).split(':');
  if (parts.length !== 3) {
    return null;
  }

  const [ivHex, authTagHex, encryptedHex] = parts;
  const key = getKeyBuffer();
  const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, 'hex')),
    decipher.final(),
  ]);

  return decrypted.toString('utf8');
}

module.exports = { encryptText, decryptText };
