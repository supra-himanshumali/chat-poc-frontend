'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import UserList from '@/components/chat/UserList';
import ChatArea from '@/components/chat/ChatArea';
import Sidebar from '@/components/layout/Sidebar';
import { useWallet } from '@/providers/WalletProvider';
import { useChat } from '@/providers/ChatProvider';

export default function Home() {
  const { isConnected, isConnecting } = useWallet();
  const { isChatUnlocked, unlockChat, isUnlocking } = useChat();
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

  if (!isChatUnlocked) {
    return (
      <main className="flex h-screen w-full bg-[#0f172a] items-center justify-center text-slate-200 font-sans selection:bg-indigo-500/30 relative overflow-hidden">
        <div className="fixed inset-0 z-0 pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-500/10 rounded-full blur-[120px]"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-violet-500/10 rounded-full blur-[120px]"></div>
        </div>

        <div className="z-10 flex flex-col items-center max-w-md w-full p-8 bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 shadow-2xl">
          <div className="w-16 h-16 mb-6 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          
          <h1 className="text-2xl font-bold mb-2 bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            Unlock Your Chat
          </h1>
          
          <p className="text-slate-400 text-center mb-8">
            To ensure your messages are secure, we need to generate your unique encryption keys. This requires a signature from your wallet.
          </p>

          <button
            onClick={unlockChat}
            disabled={isUnlocking}
            className="w-full py-3 px-6 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isUnlocking ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Unlocking...
              </>
            ) : (
              "Unlock Chat"
            )}
          </button>
        </div>
      </main>
    );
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
