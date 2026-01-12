
import nacl from 'tweetnacl';

const walletAddressStr = "0x316357418d463ddc3bc3f2d08804995d797b3cc024436a3496af90308147c837";
const identityKeyStr = "bgfgm0lrg7Wd8UKoXR+o0AIJeEBPQ8GUiCbR9QJAowI=";
const signatureStr = "0xd363f038cb8d5d430c740e8e66db719d02c58482989e31a9882c8667fbb6541c5cf81ad87a2d7510c3fcf99446ec2802e22e7993273c8f949823e3138b945705";

// Helper
const fromHexString = (hex) => {
    if (!hex) return new Uint8Array(0);
    const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
    const match = clean.match(/.{1,2}/g);
    return match ? new Uint8Array(match.map(byte => parseInt(byte, 16))) : new Uint8Array(0);
};

// 1. Prepare Public Key (Wallet Address)
const publicKeyBytes = fromHexString(walletAddressStr);
console.log("Public Key Bytes Length:", publicKeyBytes.length); 

// 2. Prepare Signature
const signatureBytes = fromHexString(signatureStr);
console.log("Signature Bytes Length:", signatureBytes.length); 

// 3. Prepare Message
const messageStr = `Verify Chat Identity: ${identityKeyStr}`;
const messageBytes = new TextEncoder().encode(messageStr);
console.log("Message:", messageStr);

// 4. Verify
try {
    const result = nacl.sign.detached.verify(messageBytes, signatureBytes, publicKeyBytes);
    console.log("Verification Result:", result);
} catch (e) {
    console.error("Verification Error:", e);
}
