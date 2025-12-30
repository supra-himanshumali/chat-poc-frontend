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
