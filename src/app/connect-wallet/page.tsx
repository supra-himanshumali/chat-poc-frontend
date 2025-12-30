"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useWallet } from "@/providers/WalletProvider";
import { authenticateUser } from "@/api/WalletApi";

export default function ConnectWalletPage() {
  const { connect, isConnected, isConnecting } = useWallet();
  const router = useRouter();

  const handleConnect = async () => {
    try {
      const { accounts, publicKey } = await connect();

      if (accounts && accounts.length > 0) {
        const walletData = {
          walletAddress: accounts[0],
          publicIdentityKey: publicKey || "placeholder_key",
        };
        try {
          const authResponse = await authenticateUser(
            walletData.walletAddress,
            walletData.publicIdentityKey
          );
          if (authResponse?.token) {
            localStorage.setItem("auth_token", authResponse.token);
          }
        } catch (authError) {
          console.error("authenticateUser failed:", authError);
        }
      }
    } catch (error) {
      console.error("Error connecting to wallet:", error);
    }
  };

  useEffect(() => {
    if (isConnected) {
      router.push("/");
    }
  }, [isConnected, router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 text-white p-4">
      <div className="max-w-md w-full bg-slate-800 rounded-2xl p-8 shadow-2xl border border-slate-700 text-center">
        <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
          Welcome to Chat App
        </h1>
        <p className="text-slate-400 mb-8">
          Connect your Starkey Wallet to continue
        </p>

        <button
          onClick={handleConnect}
          disabled={isConnecting}
          className="w-full py-3 px-6 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isConnecting ? (
            <>
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Connecting...
            </>
          ) : (
            "Connect Starkey Wallet"
          )}
        </button>

        <p className="mt-6 text-xs text-slate-500">
          Don't have Starkey?{" "}
          <a
            href="https://starkey.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-400 hover:text-indigo-300 underline"
          >
            Download here
          </a>
        </p>
      </div>
    </div>
  );
}
