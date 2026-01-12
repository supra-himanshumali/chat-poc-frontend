import axios from 'axios';
import { BACKEND_URL } from '../config/constants';

export const searchUsers = async (query: string) => {
  try {
    const token = localStorage.getItem('auth_token');
    const response = await axios.get(`${BACKEND_URL}/api/user/search`, {
      params: { query },
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    return response.data.users;
  } catch (error) {
    console.error('Error searching users:', error);
    return [];
  }
};

export const updatePublicKey = async (walletAddress: string, publicKey: string) => {
    try {
        const token = localStorage.getItem('auth_token');
        await axios.post(`${BACKEND_URL}/api/user/keys`, {
            walletAddress,
            publicKey,
        }, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        return true;
    } catch (error) {
        console.error('Error updating public key:', error);
        return false;
    }
};

export const getPublicKey = async (walletAddress: string) => {
    try {
        const token = localStorage.getItem('auth_token');
        const response = await axios.get(`${BACKEND_URL}/api/user/${walletAddress}/key`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        return response.data; 
    } catch (error) {
        console.error('Error fetching public key:', error);
        return null;
    }
};
