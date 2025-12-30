import axios from 'axios';
import { BACKEND_URL } from '../config/constants';

export const getMessages = async (roomId: string) => {
  try {
    const response = await axios.get(`${BACKEND_URL}/api/messages/${roomId}`);
    return response.data.messages;
  } catch (error) {
    console.error('Error fetching messages:', error);
    return [];
  }
};

export const getRecentChats = async (walletAddress: string) => {
  try {
    const response = await axios.get(`${BACKEND_URL}/api/messages/recent/${walletAddress}`);
    return response.data.recentChats;
  } catch (error) {
    console.error('Error fetching recent chats:', error);
    return [];
  }
};
