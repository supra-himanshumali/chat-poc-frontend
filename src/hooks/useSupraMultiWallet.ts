'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

import { WALLET_EVENTS, STORAGE_KEY, TESTNET_CHAIN_ID } from '../config/constants';

export default function useSupraMultiWallet() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<string[]>([]);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [balance, setBalance] = useState<string>('');
  const [networkData, setNetworkData] = useState<any>({});

  const getProvider = () => {
    if (typeof window !== 'undefined') {
      return (window as any)?.starkey?.supra;
    }
    return null;
  };

  const updateAccounts = async () => {
    const provider = getProvider();
    if (!provider) return;

    try {
      const responseAcc = await provider.account();
      if (responseAcc.length > 0) {
        setAccounts(responseAcc);
        setIsConnected(true);
        localStorage.setItem('starkey.accounts.0', responseAcc[0]);
        await updateBalance();
        await getNetworkData();
      } else {
        setAccounts([]);
        setIsConnected(false);
      }
    } catch (error) {
      console.error('Error updating accounts:', error);
      setAccounts([]);
      setIsConnected(false);
    }
  };

  const updateBalance = async () => {
    const provider = getProvider();
    if (!provider) return;
    try {
      const balanceData = await provider.balance();
      if (balanceData) {
        setBalance(`${balanceData.formattedBalance} ${balanceData.displayUnit}`);
      }
    } catch (error) {
      console.error('Error updating balance:', error);
    }
  };

  const getNetworkData = async () => {
    const provider = getProvider();
    if (!provider) return;
    try {
      const data = await provider.getChainId();
      setNetworkData(data || {});
    } catch (error) {
      console.error('Error getting network data:', error);
    }
  };

  useEffect(() => {
    let attempts = 0;
    const maxAttempts = 10;
    
    const checkProvider = () => {
        const provider = getProvider();
        if (provider) {
            console.log("Starkey provider detected!");
            checkSession();
            return true;
        }
        console.log("Starkey provider not found yet...");
        return false;
    };

    const checkSession = async () => {
      const provider = getProvider();
      if (provider) {
        const storedAccount = localStorage.getItem('starkey.accounts.0');
        
        if (storedAccount) {
             try {
                 const accs = await provider.account();
                 if (accs.includes(storedAccount)) {
                     setAccounts(accs);
                     setIsConnected(true);
                 }
             } catch (e) {
                 console.error("Error checking session:", e);
             }
        }
      }
    };
    
    // Initial check
    if (!checkProvider()) {
        const interval = setInterval(() => {
            attempts++;
            if (checkProvider() || attempts >= maxAttempts) {
                clearInterval(interval);
            }
        }, 500); // Check every 500ms
    }
    
    const handleExtensionEvents = (event: any) => {
        if (event?.data?.name === 'starkey-wallet-disconnected') {
            disconnect();
        }
    };
    window.addEventListener('message', handleExtensionEvents);
    return () => window.removeEventListener('message', handleExtensionEvents);
  }, []);

  const connect = async () => {
    const provider = getProvider();
    if (!provider) {
      window.open('https://starkey.app/', '_blank');
      return { accounts: []};
    }

    setIsConnecting(true);
    try {
      const accs = await provider.connect({ chainId: TESTNET_CHAIN_ID });
      if (!accs || accs.length === 0) throw new Error('No accounts found');

      try {
          const chainId = await provider.getChainId();
          if (chainId?.chainId !== TESTNET_CHAIN_ID) {
              await provider.changeNetwork({ chainId: TESTNET_CHAIN_ID });
          }
      } catch (e) {
          console.warn("Failed to switch network:", e);
      }
      setAccounts(accs);
      setIsConnected(true);
      localStorage.setItem('starkey.accounts.0', accs[0]);
      
      window.dispatchEvent(new Event(WALLET_EVENTS.CONNECTED));
      
      return { accounts: accs};
      
    } catch (error) {
      console.error('Connection failed:', error);
      disconnect();
      return { accounts: []};
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnect = async () => {
    const provider = getProvider();
    if (provider) {
      try {
        await provider.disconnect();
      } catch (e) {
        console.error('Disconnect error', e);
      }
    }
    
    setAccounts([]);
    setIsConnected(false);
    setBalance('');
    localStorage.removeItem('starkey.accounts.0');
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event(WALLET_EVENTS.DISCONNECTED));
  };

  const signMessage = async (message: string) => {
    const provider = getProvider();
    if (!provider) throw new Error("Provider not found");
    
    const hexMessage = '0x' + Buffer.from(message, 'utf8').toString('hex');
    const response = await provider.signMessage({
        message: hexMessage,
        nonce: "chat-identity-v1" 
    });
    console.log("🔐 Starkey signMessage FULL response:", JSON.stringify(response, null, 2));
    console.log("🔐 Response keys:", Object.keys(response));
    return response;
  };

  return {
    accounts,
    connect,
    disconnect,
    signMessage,
    isConnecting,
    isConnected,
    balance,
    networkData
  };
}
