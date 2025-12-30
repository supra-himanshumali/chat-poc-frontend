export const WALLET_EVENTS = {
  CONNECTED: 'wallet-connected',
  DISCONNECTED: 'wallet-disconnected',
  PRESIGNED_STATE: 'presigned-state',
  POSTSIGNED_STATE: 'postsigned-state',
  ERROR: 'wallet-error',
} as const;

export const STORAGE_KEY = 'multiwallet.selectedWallet';
export const TESTNET_CHAIN_ID = 6;
export const BACKEND_URL = 'http://localhost:5000';
