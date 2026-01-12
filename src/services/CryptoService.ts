import nacl from 'tweetnacl';
import { encodeBase64, decodeBase64 } from 'tweetnacl-util';

export interface KeyPair {
  publicKey: string; 
  privateKey: Uint8Array;
}

export interface EncryptedPayload {
  sender: string;
  recipient: string;
  keyId: string;
  iv: string;
  ciphertext: string;
  tag: string;
}

const KEY_ID = 'identity-v1';
const INFO_STRING = 'chat-msg-v1';

const log = (action: string, details: any) => {
  console.log(`[CryptoService] ${action}:`, details);
};

// --- 1. Key Generation (X25519) ---
export const generateKeyPairFromSeed = async (seedBytes: Uint8Array): Promise<KeyPair> => {
  try {
    log('generateKeyPairFromSeed', { seedLength: seedBytes.length });
    

    const keyPair = nacl.box.keyPair.fromSecretKey(seedBytes);
    
    const publicKeyBase64 = encodeBase64(keyPair.publicKey);
    
    log('generateKeyPairFromSeed', { success: true, publicKey: publicKeyBase64 });
    // console.log('generateKeyPairFromSeed', { success: true, publicKey: publicKeyBase64 });
    
    return {
      publicKey: publicKeyBase64,
      privateKey: keyPair.secretKey,
    };  
  } catch (error) {
    console.error('[CryptoService] generateKeyPairFromSeed error:', error);
    throw error;
  }
};

// --- 2. Shared Secret Derivation (ECDH) ---
export const deriveSharedSecret = (privateKey: Uint8Array, otherPublicKeyBase64: string): Uint8Array => {
  try {
    const otherPublicKey = decodeBase64(otherPublicKeyBase64);
    
    const sharedSecret = nacl.box.before(otherPublicKey, privateKey);
    
    log('deriveSharedSecret', { success: true });
    return sharedSecret;
  } catch (error) {
    console.error('[CryptoService] deriveSharedSecret error:', error);
    throw error;
  }
};

// --- 3. Key Derivation (HKDF-SHA256) ---
export const deriveKey = async (sharedSecret: Uint8Array): Promise<CryptoKey> => {
  try {
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      sharedSecret as BufferSource,
      { name: 'HKDF' },
      false,
      ['deriveKey']
    );

    const key = await window.crypto.subtle.deriveKey(
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt: new Uint8Array(), // No salt for now, or use context-specific salt if available
        info: new TextEncoder().encode(INFO_STRING),
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false, // Key is not extractable
      ['encrypt', 'decrypt']
    );

    log('deriveKey', { success: true });
    return key;
  } catch (error) {
    console.error('[CryptoService] deriveKey error:', error);
    throw error;
  }
};

// --- 4. Encryption (AES-256-GCM) ---
export const encryptMessage = async (
  message: string,
  sharedSecret: Uint8Array,
  senderWallet: string,
  recipientWallet: string
): Promise<EncryptedPayload> => {
  try {
    log('encryptMessage', { sender: senderWallet, recipient: recipientWallet, messageLength: message.length });

    const key = await deriveKey(sharedSecret);
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encodedMessage = new TextEncoder().encode(message);

    const ciphertextBuffer = await window.crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv,
      },
      key,
      encodedMessage
    );
    
    const ciphertextBytes = new Uint8Array(ciphertextBuffer);
    const tagLength = 16;
    const actualCiphertext = ciphertextBytes.slice(0, ciphertextBytes.length - tagLength);
    const tag = ciphertextBytes.slice(ciphertextBytes.length - tagLength);

    const payload: EncryptedPayload = {
      sender: senderWallet,
      recipient: recipientWallet,
      keyId: KEY_ID,
      iv: encodeBase64(iv),
      ciphertext: encodeBase64(actualCiphertext),
      tag: encodeBase64(tag),
    };

    log('encryptMessage', { success: true, payloadIV: payload.iv });
    return payload;
  } catch (error) {
    console.error('[CryptoService] encryptMessage error:', error);
    throw error;
  }
};

export const decryptMessage = async (
  payload: EncryptedPayload,
  sharedSecret: Uint8Array
): Promise<string> => {
  try {
    log('decryptMessage', { sender: payload.sender, iv: payload.iv });

    const key = await deriveKey(sharedSecret);
    const iv = decodeBase64(payload.iv);
    const ciphertext = decodeBase64(payload.ciphertext);
    const tag = decodeBase64(payload.tag);

    const encryptedBuffer = new Uint8Array(ciphertext.length + tag.length);
    encryptedBuffer.set(ciphertext);
    encryptedBuffer.set(tag, ciphertext.length);

    const decryptedBuffer = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv as unknown as BufferSource,
      },
      key,
      encryptedBuffer
    );

    const decryptedMessage = new TextDecoder().decode(decryptedBuffer);
    log('decryptMessage', { success: true });
    return decryptedMessage;
  } catch (error) {
    console.error('[CryptoService] decryptMessage error:', error);
    throw error;
  }
};

// --- 5. Signature Verification (Ed25519) ---
export const verifySignature = (
  message: string,
  signature: string,
  publicKey: string
): boolean => {
  try {
    log('verifySignature', { message, signature, publicKey });

    const cleanSignature = signature.startsWith('0x') ? signature.slice(2) : signature;
    const cleanPublicKey = publicKey.startsWith('0x') ? publicKey.slice(2) : publicKey;

    // Helper to convert hex to Uint8Array
    const fromHexString = (hex: string) => {
        if (!hex) return new Uint8Array(0);
        const match = hex.match(/.{1,2}/g);
        return match ? new Uint8Array(match.map(byte => parseInt(byte, 16))) : new Uint8Array(0);
    };

    const signatureBytes = fromHexString(cleanSignature);
    const publicKeyBytes = fromHexString(cleanPublicKey);
    
    const messageBytes = new TextEncoder().encode(message);

    const isValid = nacl.sign.detached.verify(messageBytes, signatureBytes, publicKeyBytes);

    log('verifySignature', { success: true, isValid });
    return isValid;
  } catch (error) {
    console.error('[CryptoService] verifySignature error:', error);
    return false;
  }
};
