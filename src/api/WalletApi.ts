import axios from 'axios';
import { BACKEND_URL } from '../config/constants';

export const authenticateUser = async (walletAddress: string, publicIdentityKey: string) => {
  try {
    console.log(`Authenticating user at ${BACKEND_URL}/api/wallet/auth`, { walletAddress, publicIdentityKey });
    const response = await axios.post(`${BACKEND_URL}/api/wallet/auth`, {
      walletAddress,
      publicIdentityKey,
    });
    console.log("API Response:", response.data);
    return response.data;
  } catch (error) {
    console.error('Error authenticating user:', error);
    throw error;
  }
};
