"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useWallet } from './WalletProvider';
import { useSocket } from './SocketProvider';
import { getRecentChats } from '@/api/MessageApi';

export interface ChatUser {
  id: string;
  name: string;
  avatar: string;
  status: 'online' | 'offline' | 'away';
  lastMessage: string;
  lastMessageTime: string;
  walletAddress: string;
  signature: string;
}

interface ChatContextType {
  recentChats: ChatUser[];
  addChat: (user: Partial<ChatUser>) => void;
  updateLastMessage: (walletAddress: string, message: string) => void;
  keyPair: any;
  unlockChat: () => Promise<void>;
  isChatUnlocked: boolean;
  isUnlocking: boolean;
}

const ChatContext = createContext<ChatContextType>({
  recentChats: [],
  addChat: () => {},
  updateLastMessage: () => {},
  keyPair: null,
  unlockChat: async () => {},
  isChatUnlocked: false,
  isUnlocking: false,
});

export const useChat = () => useContext(ChatContext);

export const ChatProvider = ({ children }: { children: React.ReactNode }) => {
  const { accounts } = useWallet();
  const account = accounts[0];
  const [recentChats, setRecentChats] = useState<ChatUser[]>([]);

  const { signMessage } = useWallet();
  const [keyPair, setKeyPair] = useState<any>(null);

  const [isChatUnlocked, setIsChatUnlocked] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);

  const unlockChat = async () => {
    if (!account) return;
    
    setIsUnlocking(true);
    try {

        console.log("Step 1: Signing message with WALLET to generate chat key seed...");
        const seedSignResponse = await signMessage("Access your secure chat keys. This signature allows you to decrypt your messages.");
        const seedSignature = seedSignResponse.signature; 
        
        const signatureBytes = new TextEncoder().encode(seedSignature);
        const chatKeySeed = await window.crypto.subtle.digest('SHA-256', signatureBytes);
        
        // Generate Chat KeyPair (X25519 for encryption)
        const { generateKeyPairFromSeed } = await import('@/services/CryptoService');
        const chatKeyPair = await generateKeyPairFromSeed(new Uint8Array(chatKeySeed));
        // chatKeyPair.publicKey  → Chat Public Key (shared with others for encryption)
        // chatKeyPair.privateKey → Chat Private Key (stays in memory for decryption)
        
        setKeyPair(chatKeyPair);
        console.log("Generated Chat KeyPair (separate from wallet keys)");

        // STEP 2: Sign Chat Public Key with Wallet
        
        console.log("Step 2: Signing CHAT PUBLIC KEY with WALLET...");
        const signMessage2 = `Verify Chat Identity: ${chatKeyPair.publicKey}`;
        const signResponse2 = await signMessage(signMessage2);
        console.log("🚀 ~ unlockChat ~ signResponse2:", signResponse2);
        
        // signResponse2 contains:
        // - signature: chatPubKey signed by WALLET PRIVATE KEY
        // - publicKey: WALLET PUBLIC KEY (Ed25519, needed for verification)
        const chatPubKeySignature = signResponse2.signature; // chatPubKey signed by WALLET PRIV KEY
        const walletPubKey = signResponse2.publicKey;        // WALLET PUB KEY from Starkey
        
        console.log("Signed chatPubKey with wallet. walletPubKey:", walletPubKey?.slice(0, 20) + '...');

        // STEP 3: Register with Backend
        // Send: walletAddress, walletPubKey, chatPubKey, chatPubKeySignature
        
        const { authenticateUser } = await import('@/api/WalletApi');
        const authResponse = await authenticateUser(
            account,                    // walletAddress
            walletPubKey,               // walletPubKey (Ed25519, for verification)
            chatKeyPair.publicKey,      // chatPubKey (X25519, for encryption)
            chatPubKeySignature         // chatPubKey signed by walletPrivKey
        );
        if (authResponse?.token) {
            localStorage.setItem('auth_token', authResponse.token);
        }
        console.log("Registered user with backend");

        console.log('ChatProvider: fetching recent chats for', account);
        getRecentChats(account).then(async (chats) => {
            console.log('ChatProvider: fetched recent chats', chats);
            
            const { deriveSharedSecret, decryptMessage, verifySignature } = await import('@/services/CryptoService');
            const { getPublicKey } = await import('@/api/UserApi');

            const formattedChats = await Promise.all(chats.map(async (chat: any) => {
                let content = "Encrypted Message";
                try {
                    console.log(`Attempting to decrypt message from ${chat.otherUser}`);
                    if (chat.ciphertext && chat.iv && chat.tag && chatKeyPair) {
                            const otherUserData = await getPublicKey(chat.otherUser);
                            console.log(`Fetched key data for ${chat.otherUser}:`, otherUserData ? "Found" : "Not Found");
                            
                            // otherUserData contains:
                            // - publicKey: Other user's CHAT PUBLIC KEY (for encryption)
                            // - signature: Other user's CHAT KEY ATTESTATION (chatPubKey signed by walletPrivKey)
                            // - walletPublicKey: Other user's WALLET PUBLIC KEY (for verification)
                            
                            if (otherUserData && otherUserData.publicKey && otherUserData.signature && otherUserData.walletPublicKey) { 
                                // Verify: Was this chatPubKey really signed by the wallet's private key?
                                const expectedMessage = `Verify Chat Identity: ${otherUserData.publicKey}`;
                                const isVerified = verifySignature(expectedMessage, otherUserData.signature, otherUserData.walletPublicKey);
                                
                                if (!isVerified) {
                                    console.error(`SECURITY ALERT: Signature verification failed for ${chat.otherUser}.`);
                                    content = "⚠️ Untrusted Sender (Signature Failed)";
                                } else {
                                    console.log(`Verified identity for ${chat.otherUser}`);
                                    // Derive shared secret: My chatPrivKey + Their chatPubKey
                                    const sharedSecret = deriveSharedSecret(chatKeyPair.privateKey, otherUserData.publicKey);
                                    const payload = {
                                        iv: chat.iv,
                                        ciphertext: chat.ciphertext,
                                        tag: chat.tag,
                                        keyId: 'identity-v1',
                                        sender: chat.otherUser, 
                                        recipient: account
                                    };
                                    content = await decryptMessage(payload, sharedSecret);
                                    console.log(`Decryption successful for ${chat.otherUser}`);
                                }
                            } else {
                                console.warn(`Cannot decrypt: Missing chatPubKey, chatPubKeySignature, or walletPubKey for ${chat.otherUser}`);
                            }
                    } else {
                        console.warn(`Skipping decryption: Missing fields. ChatKeyPair: ${!!chatKeyPair}, Ciphertext: ${!!chat.ciphertext}`);
                    }
                } catch (e) {
                    console.error(`Decryption failed for ${chat.otherUser}:`, e);
                }

                return {
                    id: chat.id,
                    name: chat.otherUser,
                    avatar: `https://i.pravatar.cc/150?u=${chat.otherUser}`,
                    status: 'offline', 
                    lastMessage: content,
                    lastMessageTime: new Date(chat.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    walletAddress: chat.otherUser
                };
            }));
            setRecentChats(formattedChats);
            setIsChatUnlocked(true);
        }).catch(err => console.error('ChatProvider: error fetching chats', err));

    } catch (error) {
        console.error("Error initializing chat keys:", error);
    } finally {
        setIsUnlocking(false);
    }
  };

  useEffect(() => {
    if (!account) {
      setRecentChats([]);
      setKeyPair(null);
      setIsChatUnlocked(false);
    }
  }, [account]);

  const { socket } = useSocket();

  useEffect(() => {
    if (!socket || !account) return;

    const normalizedAccount = account.toLowerCase();
    socket.emit("join_room", normalizedAccount);
    console.log(`ChatProvider: Joined personal room ${normalizedAccount}`);

    const handleReceiveMessage = (message: any) => {
        console.log("ChatProvider: Received global message:", message);
        if (message.sender.toLowerCase() !== normalizedAccount) {
            updateLastMessage(message.sender, message.content);
        }
    };

    socket.on("receive_message", handleReceiveMessage);
    socket.on("receive_notification", handleReceiveMessage);

    return () => {
        socket.off("receive_message", handleReceiveMessage);
        socket.off("receive_notification", handleReceiveMessage);
    };
  }, [socket, account]);

  const addChat = (user: Partial<ChatUser>) => {
    setRecentChats((prev) => {
      if (prev.find((c) => c.walletAddress.toLowerCase() === user.walletAddress?.toLowerCase())) {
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
        signature: user.signature || '',
        ...user
      };
      return [newUser, ...prev];
    });
  };

  const updateLastMessage = (walletAddress: string, message: string) => {
    setRecentChats((prev) => {
      const chatIndex = prev.findIndex((c) => c.walletAddress.toLowerCase() === walletAddress.toLowerCase());
      
      if (chatIndex === -1) {
          const newUser: ChatUser = {
            id: Date.now().toString(),
            name: walletAddress,
            avatar: `https://i.pravatar.cc/150?u=${walletAddress}`,
            status: 'offline',
            lastMessage: message,
            lastMessageTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            walletAddress: walletAddress,
            signature: ''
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
    <ChatContext.Provider value={{ recentChats, addChat, updateLastMessage, keyPair, unlockChat, isChatUnlocked, isUnlocking }}>
      {children}
    </ChatContext.Provider>
  );
};
