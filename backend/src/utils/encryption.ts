import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { config } from '../config/index.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16; // 128 bits
const AUTH_TAG_LENGTH = 16; // 128 bits

// Validar que la key tenga 32 bytes exactos para AES-256
const getEncryptionKey = (): Buffer => {
  const key = config.encryption.key;
  if (key.length !== 32) {
    throw new Error('ENCRYPTION_KEY debe tener exactamente 32 caracteres (256 bits)');
  }
  return Buffer.from(key);
};

/**
 * Cifra un string usando AES-256-GCM
 * @param plainText - Texto plano a cifrar
 * @returns Objeto con ciphertext (base64) y nonce (base64)
 */
export const encrypt = (plainText: string): { ciphertext: string; nonce: string } => {
  const iv = randomBytes(IV_LENGTH);
  const key = getEncryptionKey();
  
  const cipher = createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(plainText, 'utf8', 'base64');
  encrypted += cipher.final('base64');
  
  const authTag = cipher.getAuthTag();
  
  return {
    ciphertext: encrypted,
    nonce: iv.toString('base64'),
  };
};

/**
 * Descifra un string usando AES-256-GCM
 * @param ciphertext - Texto cifrado en base64
 * @param nonce - Nonce en base64
 * @param authTag - Auth tag en base64
 * @returns Texto plano descifrado
 */
export const decrypt = (ciphertext: string, nonce: string, authTag: string): string => {
  const key = getEncryptionKey();
  const iv = Buffer.from(nonce, 'base64');
  const authTagBuffer = Buffer.from(authTag, 'base64');
  
  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTagBuffer);
  
  let decrypted = decipher.update(ciphertext, 'base64', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
};

/**
 * Cifra y guarda como BYTEA para PostgreSQL
 * Formato: [nonce (16 bytes)][authTag (16 bytes)][ciphertext]
 */
export const encryptForPostgres = (plainText: string): { encryptedToken: Buffer; nonce: Buffer } => {
  const iv = randomBytes(IV_LENGTH);
  const key = getEncryptionKey();
  
  const cipher = createCipheriv(ALGORITHM, key, iv);
  
  const encryptedBuffer = Buffer.concat([
    cipher.update(plainText, 'utf8'),
    cipher.final(),
  ]);
  
  const authTag = cipher.getAuthTag();
  
  // Combinar nonce + authTag + ciphertext en un solo buffer
  const fullBuffer = Buffer.concat([iv, authTag, encryptedBuffer]);
  
  return {
    encryptedToken: fullBuffer,
    nonce: iv, // Guardamos el nonce por separado para compatibilidad
  };
};

/**
 * Descifra desde formato BYTEA de PostgreSQL
 */
export const decryptFromPostgres = (fullBuffer: Buffer, nonce: Buffer): string => {
  const key = getEncryptionKey();
  
  // Extraer componentes del buffer
  const authTag = fullBuffer.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const ciphertext = fullBuffer.subarray(IV_LENGTH + AUTH_TAG_LENGTH);
  
  const decipher = createDecipheriv(ALGORITHM, key, nonce);
  decipher.setAuthTag(authTag);
  
  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  
  return decrypted.toString('utf8');
};
