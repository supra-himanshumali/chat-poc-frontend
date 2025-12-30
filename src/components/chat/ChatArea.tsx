"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useWallet } from "@/providers/WalletProvider";
import { useSocket } from "@/providers/SocketProvider";
import { useChat } from "@/providers/ChatProvider";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

interface Message {
  id: number;
  sender: string;
  content: string;
  time: string;
  isMe: boolean;
  avatar: string;
}

import { getMessages } from "@/api/MessageApi";

export default function ChatArea() {
  const { accounts } = useWallet();
  const account = accounts[0];
  const { socket } = useSocket();
  const { addChat, updateLastMessage } = useChat();
  const searchParams = useSearchParams();
  const chatWith = searchParams.get("chatWith");
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    setMessages([]); 
    if (!socket || !account || !chatWith) return;

    addChat({
        walletAddress: chatWith,
        name: chatWith,
        avatar: `https://i.pravatar.cc/150?u=${chatWith}`
    });

    const roomId = [account, chatWith].sort().join("_");
    console.log("🔗 Joining Room:", roomId);
    console.log("👤 My Account:", account);
    console.log("💬 Chat With:", chatWith);
    
    getMessages(roomId).then((history) => {
        const formattedHistory = history.map((msg: any) => ({
            id: msg.id,
            sender: msg.sender,
            content: msg.content,
            time: new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isMe: msg.sender === account,
            avatar: msg.sender === account ? 'https://i.pravatar.cc/150?u=me' : 'https://i.pravatar.cc/150?u=a'
        }));
        setMessages(formattedHistory);
    });

    socket.emit("join_room", roomId);

    const handleReceiveMessage = (message: any) => {
        console.log("Frontend received message:", message);
        
        updateLastMessage(message.sender === account ? chatWith : message.sender, message.content);

        setMessages((prev) => [...prev, {
            id: Date.now(),
            sender: message.sender,
            content: message.content,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isMe: message.sender === account,
            avatar: message.sender === account ? 'https://i.pravatar.cc/150?u=me' : 'https://i.pravatar.cc/150?u=a'
        }]);
    };

    socket.on("receive_message", handleReceiveMessage);

    return () => {
        socket.off("receive_message", handleReceiveMessage);
    };
  }, [socket, account, chatWith]);

  const sendMessage = () => {
    if (!inputMessage.trim() || !socket || !account || !chatWith) return;

    const roomId = [account, chatWith].sort().join("_");
    const messageData = {
        room: roomId,
        message: {
            sender: account,
            content: inputMessage,
        }
    };

    socket.emit("send_message", messageData);
    
    // Update last message immediately for sender
    updateLastMessage(chatWith, inputMessage);
    
    setInputMessage("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-900/90 backdrop-blur-sm relative overflow-hidden">
      <div className="h-20 border-b border-slate-700/50 flex items-center px-8 justify-between bg-slate-900/50 backdrop-blur-md z-10">
        <div className="flex items-center gap-4">
          <div className="relative">
            <img src="https://i.pravatar.cc/150?u=a" alt="Alice" className="w-10 h-10 rounded-full ring-2 ring-indigo-500/50" />
            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-slate-900"></div>
          </div>
          <div>
            <h2 className="text-slate-100 font-semibold text-lg">
              {chatWith ? `${chatWith.slice(0, 6)}...${chatWith.slice(-4)}` : "Select a user"}
            </h2>
            <span className="text-indigo-400 text-sm flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse"></span>
              Online
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4 text-slate-400">
          <button className="p-2 hover:bg-slate-800 rounded-full transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </button>
          <button className="p-2 hover:bg-slate-800 rounded-full transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8 space-y-6 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex items-end gap-3 ${msg.isMe ? 'flex-row-reverse' : 'flex-row'}`}>
            <img src={msg.avatar} alt={msg.sender} className="w-8 h-8 rounded-full mb-1" />
            <div className={`max-w-[70%] p-4 rounded-2xl ${
              msg.isMe 
                ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white rounded-br-none shadow-lg shadow-indigo-500/20' 
                : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700/50'
            }`}>
              <p className="leading-relaxed">{msg.content}</p>
              <span className={`text-xs mt-2 block ${msg.isMe ? 'text-indigo-200' : 'text-slate-500'}`}>{msg.time}</span>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-6 bg-slate-900/50 backdrop-blur-md border-t border-slate-700/50">
        <div className="flex items-center gap-4 bg-slate-800/50 p-2 rounded-2xl border border-slate-700/50 focus-within:border-indigo-500/50 focus-within:ring-1 focus-within:ring-indigo-500/50 transition-all">
          <button className="p-2 text-slate-400 hover:text-indigo-400 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
          </button>
          <input 
            type="text" 
            placeholder="Type your message..." 
            className="flex-1 bg-transparent text-slate-200 placeholder-slate-500 focus:outline-none"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
          />
          <button className="p-2 text-slate-400 hover:text-indigo-400 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </button>
          <button 
            onClick={sendMessage}
            className="p-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl transition-all shadow-lg shadow-indigo-500/25"
          >
            <svg className="w-5 h-5 transform rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
}
