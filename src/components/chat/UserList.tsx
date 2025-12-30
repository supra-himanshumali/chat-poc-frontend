import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { searchUsers } from '../../api/UserApi';
import { useChat } from '@/providers/ChatProvider';

export default function UserList() {
  const router = useRouter();
  const { recentChats, addChat } = useChat();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchQuery.trim()) {
        setIsSearching(true);
        const results = await searchUsers(searchQuery);
        setSearchResults(results);
        setIsSearching(false);
      } else {
        setSearchResults([]);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const handleUserClick = (user: any) => {
    addChat({
        walletAddress: user.walletAddress,
        name: user.walletAddress, // Or fetch name if available
        avatar: `https://i.pravatar.cc/150?u=${user.walletAddress}`
    });
    router.push(`/?chatWith=${user.walletAddress}`);
    setSearchQuery('');
    setSearchResults([]);
  };

  const handleRecentChatClick = (walletAddress: string) => {
      router.push(`/?chatWith=${walletAddress}`);
  };

  return (
    <div className="w-80 h-full bg-slate-900/95 backdrop-blur-xl border-r border-slate-700/50 flex flex-col">
      <div className="p-6 border-b border-slate-700/50">
        <h2 className="text-2xl font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
          Messages
        </h2>
        <div className="mt-4 relative">
          <input
            type="text"
            placeholder="Search users by address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-800/50 text-slate-200 rounded-xl py-2 px-4 pl-10 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all placeholder-slate-500"
          />
          <svg className="w-5 h-5 text-slate-500 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {searchQuery ? (
           <div className="space-y-2">
             {isSearching ? (
               <div className="text-slate-400 text-center py-4">Searching...</div>
             ) : searchResults.length > 0 ? (
               searchResults.map((user) => (
                 <div 
                   key={user.id} 
                   onClick={() => handleUserClick(user)}
                   className="group flex items-center gap-4 p-3 rounded-xl hover:bg-slate-800/50 cursor-pointer transition-all duration-200 border border-transparent hover:border-slate-700/50"
                 >
                   <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white font-bold text-sm">
                     {user.walletAddress.slice(0, 2).toUpperCase()}
                   </div>
                   <div className="flex-1 min-w-0">
                     <h3 className="text-slate-200 font-medium truncate group-hover:text-indigo-300 transition-colors">
                       {user.walletAddress.slice(0, 6)}...{user.walletAddress.slice(-4)}
                     </h3>
                   </div>
                 </div>
               ))
             ) : (
               <div className="text-slate-500 text-center py-4">No users found</div>
             )}
           </div>
        ) : (
          recentChats.map((user) => (
          <div 
            key={user.id} 
            onClick={() => handleRecentChatClick(user.walletAddress)}
            className="group flex items-center gap-4 p-3 rounded-xl hover:bg-slate-800/50 cursor-pointer transition-all duration-200 border border-transparent hover:border-slate-700/50"
          >
            <div className="relative">
              <img src={user.avatar} alt={user.name} className="w-12 h-12 rounded-full object-cover ring-2 ring-slate-700 group-hover:ring-indigo-500/50 transition-all" />
              <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-slate-900 ${
                user.status === 'online' ? 'bg-green-500' : 
                user.status === 'away' ? 'bg-yellow-500' : 'bg-slate-500'
              }`}></div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-baseline">
                <h3 className="text-slate-200 font-medium truncate group-hover:text-indigo-300 transition-colors">
                    {user.walletAddress ? `${user.walletAddress.slice(0, 6)}...${user.walletAddress.slice(-4)}` : user.name}
                </h3>
                <span className="text-xs text-slate-500">{user.lastMessageTime}</span>
              </div>
              <p className="text-sm text-slate-400 truncate group-hover:text-slate-300 transition-colors">{user.lastMessage}</p>
            </div>
          </div>
        ))
        )}
      </div>
    </div>
  );
}
