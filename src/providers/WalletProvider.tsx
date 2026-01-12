'use client'

import React, { createContext, useContext, ReactNode } from 'react'
import useSupraMultiWallet from '@/hooks/useSupraMultiWallet'

interface WalletContextType {
  accounts: string[];
  connect: () => Promise<{ accounts: string[] }>;
  disconnect: () => Promise<void>;
  signMessage: (message: string) => Promise<any>;
  isConnecting: boolean;
  isConnected: boolean;
}

const SupraContext = createContext<WalletContextType | null>(null)

export function WalletProvider({ children }: { children: ReactNode }) {
  const wallet = useSupraMultiWallet()

  return (
    <SupraContext.Provider value={wallet}>
      {children}
    </SupraContext.Provider>
  )
}

export function useWallet() {
  const context = useContext(SupraContext)
  if (!context) {
    throw new Error('useWallet must be used within a WalletProvider')
  }
  return context
}
