"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useWallet } from './WalletProvider';
import { getRecentChats } from '@/api/MessageApi';

export interface ChatUser {
  id: string;
  name: string;
  avatar: string;
  status: 'online' | 'offline' | 'away';
  lastMessage: string;
  lastMessageTime: string;
  walletAddress: string;
}

interface ChatContextType {
  recentChats: ChatUser[];
  addChat: (user: Partial<ChatUser>) => void;
  updateLastMessage: (walletAddress: string, message: string) => void;
}

const ChatContext = createContext<ChatContextType>({
  recentChats: [],
  addChat: () => {},
  updateLastMessage: () => {},
});

export const useChat = () => useContext(ChatContext);

export const ChatProvider = ({ children }: { children: React.ReactNode }) => {
  const { accounts } = useWallet();
  const account = accounts[0];
  const [recentChats, setRecentChats] = useState<ChatUser[]>([]);

  useEffect(() => {
    console.log('ChatProvider: account changed', account);
    if (account) {
      console.log('ChatProvider: fetching recent chats for', account);
      getRecentChats(account).then((chats) => {
        console.log('ChatProvider: fetched recent chats', chats);
        const formattedChats = chats.map((chat: any) => ({
          id: chat.id,
          name: chat.otherUser,
          avatar: `https://i.pravatar.cc/150?u=${chat.otherUser}`,
          status: 'offline', 
          lastMessage: chat.content,
          lastMessageTime: new Date(chat.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          walletAddress: chat.otherUser
        }));
        setRecentChats(formattedChats);
      }).catch(err => console.error('ChatProvider: error fetching chats', err));
    } else {
      setRecentChats([]);
    }
  }, [account]);

  const addChat = (user: Partial<ChatUser>) => {
    setRecentChats((prev) => {
      if (prev.find((c) => c.walletAddress === user.walletAddress)) {
        return prev;
      }
      const newUser: ChatUser = {
        id: Date.now().toString(),
        name: user.name || user.walletAddress || 'Unknown',
        avatar: user.avatar || `https://i.pravatar.cc/150?u=${user.walletAddress}`,
        status: 'offline',
        lastMessage: '',
        lastMessageTime: '',
        walletAddress: user.walletAddress!,
        ...user
      };
      return [newUser, ...prev];
    });
  };

  const updateLastMessage = (walletAddress: string, message: string) => {
    setRecentChats((prev) => {
      const chatIndex = prev.findIndex((c) => c.walletAddress === walletAddress);
      
      if (chatIndex === -1) {
          const newUser: ChatUser = {
            id: Date.now().toString(),
            name: walletAddress,
            avatar: `https://i.pravatar.cc/150?u=${walletAddress}`,
            status: 'offline',
            lastMessage: message,
            lastMessageTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            walletAddress: walletAddress
          };
          return [newUser, ...prev];
      }

      const updatedChats = [...prev];
      updatedChats[chatIndex] = {
        ...updatedChats[chatIndex],
        lastMessage: message,
        lastMessageTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      
      const chat = updatedChats.splice(chatIndex, 1)[0];
      updatedChats.unshift(chat);
      
      return updatedChats;
    });
  };

  return (
    <ChatContext.Provider value={{ recentChats, addChat, updateLastMessage }}>
      {children}
    </ChatContext.Provider>
  );
};
