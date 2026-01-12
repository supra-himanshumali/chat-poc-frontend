import axios from 'axios';
import { BACKEND_URL } from '../config/constants';

/**
 * Registers/authenticates a user with the backend.
 * 
 * @param walletAddress - User's Supra wallet address (e.g., 0x536e...)
 * @param walletPubKey - User's WALLET PUBLIC KEY (Ed25519, from Starkey, for verification)
 * @param chatPubKey - User's CHAT PUBLIC KEY (X25519, derived from seed, for encryption)
 * @param chatPubKeySignature - chatPubKey signed by wallet's private key (proves ownership)
 */
export const authenticateUser = async (
  walletAddress: string, 
  walletPubKey: string, 
  chatPubKey: string, 
  chatPubKeySignature: string
) => {
  try {
    console.log(`Registering user at ${BACKEND_URL}/api/wallet/auth`, { 
      walletAddress, 
      walletPubKey: walletPubKey.slice(0, 20) + '...', 
      chatPubKey: chatPubKey.slice(0, 20) + '...' 
    });
    const response = await axios.post(`${BACKEND_URL}/api/wallet/auth`, {
      walletAddress,
      walletPublicKey: walletPubKey,        // Backend expects: walletPublicKey
      publicIdentityKey: chatPubKey,         // Backend expects: publicIdentityKey
      signature: chatPubKeySignature         // Backend expects: signature
    });
    console.log("API Response:", response.data);
    return response.data;
  } catch (error) {
    console.error('Error authenticating user:', error);
    throw error;
  }
};
