'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import UserList from '@/components/chat/UserList';
import ChatArea from '@/components/chat/ChatArea';
import Sidebar from '@/components/layout/Sidebar';
import { useWallet } from '@/providers/WalletProvider';

export default function Home() {
  const { isConnected, isConnecting, accounts } = useWallet();
  const router = useRouter();

  useEffect(() => {
    if (!isConnecting && !isConnected) {
      router.push('/connect-wallet');
    }
  }, [isConnecting, isConnected, router]);

  if (isConnecting) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#0f172a] text-slate-200">
        <div className="animate-pulse">Loading...</div>
      </div>
    );
  }

  if (!isConnected) {
    return null; 
  }

  return (
    <main className="flex h-screen w-full bg-[#0f172a] overflow-hidden text-slate-200 font-sans selection:bg-indigo-500/30">
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-500/10 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-violet-500/10 rounded-full blur-[120px]"></div>
      </div>

      <div className="flex w-full h-full z-10 relative">
        <Sidebar />
        <UserList />
        <ChatArea />
      </div>
    </main>
  );
}
