"use client";

import nacl from 'tweetnacl';
import { encodeBase64, decodeBase64 } from 'tweetnacl-util';

// ─────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────

export interface SimulatedUser {
  name: string;
  role: 'sender' | 'recipient' | 'attacker';
  color: string;
  publicKey: string;
  privateKey: Uint8Array;
}

export interface SimulatedDatabase {
  [walletAddress: string]: string; // Maps wallet address to public key
}

export interface AttackStep {
  step: number;
  title: string;
  description: string;
  status: 'pending' | 'active' | 'complete';
  result?: string;
}

// ─────────────────────────────────────────────────────────────────
// Key Generation (Simulated - Uses random keys for demo)
// ─────────────────────────────────────────────────────────────────

export const generateSimulatedKeyPair = (): { publicKey: string; privateKey: Uint8Array } => {
  const keyPair = nacl.box.keyPair();
  return {
    publicKey: encodeBase64(keyPair.publicKey),
    privateKey: keyPair.secretKey
  };
};

// ─────────────────────────────────────────────────────────────────
// Create Simulated Users
// ─────────────────────────────────────────────────────────────────

export const createSimulatedUsers = (): { alice: SimulatedUser; bob: SimulatedUser; mallory: SimulatedUser } => {
  const aliceKeys = generateSimulatedKeyPair();
  const bobKeys = generateSimulatedKeyPair();
  const malloryKeys = generateSimulatedKeyPair();

  return {
    alice: {
      name: 'Alice',
      role: 'sender',
      color: '#4ade80', // green
      publicKey: aliceKeys.publicKey,
      privateKey: aliceKeys.privateKey
    },
    bob: {
      name: 'Bob',
      role: 'recipient',
      color: '#60a5fa', // blue
      publicKey: bobKeys.publicKey,
      privateKey: bobKeys.privateKey
    },
    mallory: {
      name: 'Mallory',
      role: 'attacker',
      color: '#f87171', // red
      publicKey: malloryKeys.publicKey,
      privateKey: malloryKeys.privateKey
    }
  };
};

// ─────────────────────────────────────────────────────────────────
// Simulated Database Operations
// ─────────────────────────────────────────────────────────────────

export const createDatabase = (alice: SimulatedUser, bob: SimulatedUser): SimulatedDatabase => {
  return {
    'alice': alice.publicKey,
    'bob': bob.publicKey
  };
};

export const performMitmKeyReplacement = (
  db: SimulatedDatabase,
  targetUser: string,
  attackerPublicKey: string
): SimulatedDatabase => {
  return {
    ...db,
    [targetUser]: attackerPublicKey
  };
};

// ─────────────────────────────────────────────────────────────────
// HKDF Key Derivation (Simplified for demo)
// ─────────────────────────────────────────────────────────────────

const deriveKeyFromSharedSecret = async (sharedSecret: Uint8Array): Promise<CryptoKey> => {
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    sharedSecret as BufferSource,
    { name: 'HKDF' },
    false,
    ['deriveKey']
  );

  return await window.crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: new Uint8Array(),
      info: new TextEncoder().encode('chat-msg-v1')
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
};

// ─────────────────────────────────────────────────────────────────
// Encryption/Decryption
// ─────────────────────────────────────────────────────────────────

export const encryptWithKey = async (
  message: string,
  senderPrivateKey: Uint8Array,
  recipientPublicKey: string
): Promise<{ iv: string; ciphertext: string; tag: string }> => {
  const recipientPubKeyBytes = decodeBase64(recipientPublicKey);
  const sharedSecret = nacl.box.before(recipientPubKeyBytes, senderPrivateKey);
  
  const key = await deriveKeyFromSharedSecret(sharedSecret);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encodedMessage = new TextEncoder().encode(message);

  const ciphertextBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encodedMessage
  );

  const ciphertextBytes = new Uint8Array(ciphertextBuffer);
  const tagLength = 16;
  const actualCiphertext = ciphertextBytes.slice(0, ciphertextBytes.length - tagLength);
  const tag = ciphertextBytes.slice(ciphertextBytes.length - tagLength);

  return {
    iv: encodeBase64(iv),
    ciphertext: encodeBase64(actualCiphertext),
    tag: encodeBase64(tag)
  };
};

export const decryptWithKey = async (
  encryptedData: { iv: string; ciphertext: string; tag: string },
  recipientPrivateKey: Uint8Array,
  senderPublicKey: string
): Promise<{ success: boolean; message: string }> => {
  try {
    const senderPubKeyBytes = decodeBase64(senderPublicKey);
    const sharedSecret = nacl.box.before(senderPubKeyBytes, recipientPrivateKey);
    
    const key = await deriveKeyFromSharedSecret(sharedSecret);
    const iv = decodeBase64(encryptedData.iv);
    const ciphertext = decodeBase64(encryptedData.ciphertext);
    const tag = decodeBase64(encryptedData.tag);

    const encryptedBuffer = new Uint8Array(ciphertext.length + tag.length);
    encryptedBuffer.set(ciphertext);
    encryptedBuffer.set(tag, ciphertext.length);

    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      encryptedBuffer as BufferSource
    );

    const decryptedMessage = new TextDecoder().decode(decryptedBuffer);
    return { success: true, message: decryptedMessage };
  } catch (error) {
    return { success: false, message: 'Decryption Failed - Wrong Key!' };
  }
};
