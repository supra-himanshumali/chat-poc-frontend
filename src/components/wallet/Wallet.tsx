'use client';

import React from 'react';
import { useWallet } from '../../providers/WalletProvider';
import { authenticateUser } from '../../api/WalletApi';

interface WalletProps {
  isExpanded: boolean;
}


export default function Wallet({ isExpanded }: WalletProps) {
  const { accounts, connect, disconnect, isConnected } = useWallet();
  const account = accounts && accounts[0];

  const handleConnect = async () => { 
    try {
        const { accounts, publicKey } = await connect();
        
        if (accounts && accounts.length > 0) {
            const walletData = {
                walletAddress: accounts[0],
                publicIdentityKey: publicKey || "placeholder_key" 
            }
            try {
                await authenticateUser(walletData.walletAddress, walletData.publicIdentityKey);
            } catch (authError) {
                console.error("authenticateUser failed:", authError);
            }
        }
    } catch (error) {
        console.error("Error connecting to wallet:", error);
    }
}

const handleDisconnect = () => {
    try {
        disconnect();
    } catch (error) {
        console.error("Error disconnecting from wallet:", error);
    }
}


  if (isConnected && account) {
    return (
      <div className={`flex flex-col gap-3 transition-all duration-300 ${isExpanded ? 'items-stretch' : 'items-center'}`}>
        <div className={`flex items-center ${isExpanded ? 'justify-between' : 'justify-center'}`}>
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white font-bold shadow-lg shadow-indigo-500/20">
            {account.slice(0, 2).toUpperCase()}
          </div>
          <div className={`ml-3 overflow-hidden transition-all duration-300 ${isExpanded ? 'w-auto opacity-100' : 'w-0 opacity-0'}`}>
            <p className="text-sm font-medium text-slate-200">Connected</p>
            <p className="text-xs text-slate-400 font-mono">{account.slice(0, 6)}...{account.slice(-4)}</p>
          </div>
        </div>
        
        <button 
          onClick={handleDisconnect}
          className={`flex items-center justify-center p-2 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 transition-all ${isExpanded ? 'w-full' : 'w-10 h-10'}`}
          title="Disconnect"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <span className={`ml-2 font-medium whitespace-nowrap overflow-hidden transition-all duration-300 ${isExpanded ? 'w-auto opacity-100' : 'w-0 opacity-0'}`}>
            Disconnect
          </span>
        </button>
      </div>
    );
  }

  return (
    <button 
      onClick={handleConnect}
      className={`flex items-center p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-lg shadow-indigo-500/20 ${isExpanded ? 'w-full justify-start px-4' : 'w-10 h-10 justify-center'}`}
      title="Connect Wallet"
    >
      <svg className="w-6 h-6 min-w-[24px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
      <span className={`ml-3 font-medium whitespace-nowrap overflow-hidden transition-all duration-300 ${isExpanded ? 'w-auto opacity-100' : 'w-0 opacity-0'}`}>
        Connect Wallet
      </span>
    </button>
  );
}
