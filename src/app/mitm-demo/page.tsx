"use client";

import React, { useState, useEffect } from 'react';
import {
  createSimulatedUsers,
  createDatabase,
  performMitmKeyReplacement,
  encryptWithKey,
  decryptWithKey,
  SimulatedUser,
  SimulatedDatabase,
  AttackStep
} from '@/services/MitmDemoService';

// ─────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────

const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0f0f23 0%, #1a1a3e 50%, #0f0f23 100%)',
    color: '#e0e0e0',
    padding: '2rem',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  },
  header: {
    textAlign: 'center' as const,
    marginBottom: '2rem'
  },
  title: {
    fontSize: '2.5rem',
    fontWeight: 'bold',
    background: 'linear-gradient(90deg, #f87171, #fbbf24, #f87171)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    marginBottom: '0.5rem'
  },
  subtitle: {
    color: '#9ca3af',
    fontSize: '1.1rem'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '1.5rem',
    maxWidth: '1400px',
    margin: '0 auto'
  },
  card: {
    background: 'rgba(30, 30, 60, 0.6)',
    borderRadius: '1rem',
    padding: '1.5rem',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    backdropFilter: 'blur(10px)'
  },
  userCard: (color: string) => ({
    ...styles.card,
    borderTop: `3px solid ${color}`
  }),
  cardTitle: {
    fontSize: '1.25rem',
    fontWeight: '600',
    marginBottom: '1rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  keyBox: {
    background: 'rgba(0, 0, 0, 0.3)',
    borderRadius: '0.5rem',
    padding: '0.75rem',
    fontSize: '0.75rem',
    fontFamily: 'monospace',
    wordBreak: 'break-all' as const,
    marginTop: '0.5rem'
  },
  label: {
    fontSize: '0.875rem',
    color: '#9ca3af',
    marginTop: '1rem',
    marginBottom: '0.25rem'
  },
  button: {
    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    border: 'none',
    borderRadius: '0.5rem',
    padding: '0.75rem 1.5rem',
    color: 'white',
    fontWeight: '600',
    cursor: 'pointer',
    fontSize: '1rem',
    transition: 'transform 0.2s, opacity 0.2s',
    marginTop: '1rem'
  },
  attackButton: {
    background: 'linear-gradient(135deg, #dc2626, #f87171)',
    border: 'none',
    borderRadius: '0.5rem',
    padding: '0.75rem 1.5rem',
    color: 'white',
    fontWeight: '600',
    cursor: 'pointer',
    fontSize: '1rem',
    marginTop: '1rem'
  },
  stepList: {
    listStyle: 'none',
    padding: 0,
    margin: 0
  },
  step: (status: string) => ({
    padding: '1rem',
    marginBottom: '0.75rem',
    borderRadius: '0.5rem',
    background: status === 'complete' ? 'rgba(34, 197, 94, 0.15)' :
                status === 'active' ? 'rgba(251, 191, 36, 0.15)' :
                'rgba(255, 255, 255, 0.05)',
    border: `1px solid ${status === 'complete' ? '#22c55e' :
             status === 'active' ? '#fbbf24' : 'rgba(255, 255, 255, 0.1)'}`,
    transition: 'all 0.3s ease'
  }),
  stepNumber: (status: string) => ({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    background: status === 'complete' ? '#22c55e' :
                status === 'active' ? '#fbbf24' : '#4b5563',
    color: 'white',
    fontSize: '0.75rem',
    fontWeight: 'bold',
    marginRight: '0.75rem'
  }),
  result: (success: boolean) => ({
    marginTop: '0.5rem',
    padding: '0.5rem 0.75rem',
    borderRadius: '0.25rem',
    fontSize: '0.875rem',
    fontFamily: 'monospace',
    background: success ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)',
    color: success ? '#4ade80' : '#f87171',
    borderLeft: `3px solid ${success ? '#22c55e' : '#ef4444'}`
  }),
  databaseTable: {
    width: '100%',
    borderCollapse: 'collapse' as const,
    marginTop: '1rem'
  },
  th: {
    textAlign: 'left' as const,
    padding: '0.5rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
    color: '#9ca3af',
    fontSize: '0.75rem',
    textTransform: 'uppercase' as const
  },
  td: {
    padding: '0.5rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
    fontSize: '0.8rem',
    fontFamily: 'monospace'
  },
  compromised: {
    color: '#f87171',
    fontWeight: 'bold'
  },
  messageBox: {
    background: 'rgba(0, 0, 0, 0.4)',
    borderRadius: '0.5rem',
    padding: '1rem',
    marginTop: '1rem',
    textAlign: 'center' as const
  },
  warningBanner: {
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid #f87171',
    borderRadius: '0.5rem',
    padding: '1rem',
    marginBottom: '2rem',
    textAlign: 'center' as const,
    maxWidth: '1400px',
    margin: '0 auto 2rem auto'
  }
};

// ─────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────

export default function MitmDemoPage() {
  const [users, setUsers] = useState<{ alice: SimulatedUser; bob: SimulatedUser; mallory: SimulatedUser } | null>(null);
  const [database, setDatabase] = useState<SimulatedDatabase>({});
  const [compromisedDb, setCompromisedDb] = useState<SimulatedDatabase | null>(null);
  const [message, setMessage] = useState("Hello Alice! This is a secret message.");
  const [encryptedData, setEncryptedData] = useState<{ iv: string; ciphertext: string; tag: string } | null>(null);
  const [steps, setSteps] = useState<AttackStep[]>([
    { step: 1, title: "Generate Keys", description: "All parties generate their X25519 key pairs", status: 'pending' },
    { step: 2, title: "Upload to Server", description: "Alice and Bob upload their public keys to the database", status: 'pending' },
    { step: 3, title: "MITM Attack!", description: "Mallory replaces Alice's public key with her own in the database", status: 'pending' },
    { step: 4, title: "Bob Encrypts", description: "Bob fetches 'Alice's' public key and encrypts a message", status: 'pending' },
    { step: 5, title: "Mallory Decrypts", description: "Mallory uses her private key to decrypt the message", status: 'pending' },
    { step: 6, title: "Alice Fails", description: "Alice tries to decrypt but fails - she doesn't have the right key!", status: 'pending' }
  ]);
  const [currentStep, setCurrentStep] = useState(0);
  const [malloryResult, setMalloryResult] = useState<{ success: boolean; message: string } | null>(null);
  const [aliceResult, setAliceResult] = useState<{ success: boolean; message: string } | null>(null);

  const updateStep = (stepNum: number, status: 'pending' | 'active' | 'complete', result?: string) => {
    setSteps(prev => prev.map(s => 
      s.step === stepNum ? { ...s, status, result } : 
      s.step < stepNum ? { ...s, status: 'complete' } : s
    ));
    setCurrentStep(stepNum);
  };

  const resetDemo = () => {
    setUsers(null);
    setDatabase({});
    setCompromisedDb(null);
    setEncryptedData(null);
    setMalloryResult(null);
    setAliceResult(null);
    setSteps(prev => prev.map(s => ({ ...s, status: 'pending', result: undefined })));
    setCurrentStep(0);
  };

  const runStep1 = async () => {
    updateStep(1, 'active');
    await new Promise(r => setTimeout(r, 500));
    const newUsers = createSimulatedUsers();
    setUsers(newUsers);
    updateStep(1, 'complete', '✓ All key pairs generated');
  };

  const runStep2 = async () => {
    if (!users) return;
    updateStep(2, 'active');
    await new Promise(r => setTimeout(r, 500));
    const db = createDatabase(users.alice, users.bob);
    setDatabase(db);
    updateStep(2, 'complete', '✓ Public keys stored in database');
  };

  const runStep3 = async () => {
    if (!users) return;
    updateStep(3, 'active');
    await new Promise(r => setTimeout(r, 800));
    const compromised = performMitmKeyReplacement(database, 'alice', users.mallory.publicKey);
    setCompromisedDb(compromised);
    updateStep(3, 'complete', "⚠️ Alice's key replaced with Mallory's!");
  };

  const runStep4 = async () => {
    if (!users || !compromisedDb) return;
    updateStep(4, 'active');
    await new Promise(r => setTimeout(r, 500));
    // Bob fetches "Alice's" key from compromised database (actually Mallory's key)
    const fakeAliceKey = compromisedDb['alice'];
    const encrypted = await encryptWithKey(message, users.bob.privateKey, fakeAliceKey);
    setEncryptedData(encrypted);
    updateStep(4, 'complete', '✓ Message encrypted using compromised key');
  };

  const runStep5 = async () => {
    if (!users || !encryptedData) return;
    updateStep(5, 'active');
    await new Promise(r => setTimeout(r, 500));
    // Mallory decrypts using her private key and Bob's public key
    const result = await decryptWithKey(encryptedData, users.mallory.privateKey, users.bob.publicKey);
    setMalloryResult(result);
    updateStep(5, 'complete', result.success ? `✓ Decrypted: "${result.message}"` : '✗ Failed');
  };

  const runStep6 = async () => {
    if (!users || !encryptedData) return;
    updateStep(6, 'active');
    await new Promise(r => setTimeout(r, 500));
    // Alice tries to decrypt using her own private key and Bob's public key
    const result = await decryptWithKey(encryptedData, users.alice.privateKey, users.bob.publicKey);
    setAliceResult(result);
    updateStep(6, 'complete', result.success ? '✓ Decrypted!' : '✗ FAILED - Wrong shared secret!');
  };

  const runAllSteps = async () => {
    resetDemo();
    await new Promise(r => setTimeout(r, 300));
    
    // Step 1: Generate Keys
    updateStep(1, 'active');
    await new Promise(r => setTimeout(r, 500));
    const newUsers = createSimulatedUsers();
    setUsers(newUsers);
    updateStep(1, 'complete', '✓ All key pairs generated');
    
    await new Promise(r => setTimeout(r, 600));
    
    // Step 2: Upload to Server
    updateStep(2, 'active');
    await new Promise(r => setTimeout(r, 500));
    const db = createDatabase(newUsers.alice, newUsers.bob);
    setDatabase(db);
    updateStep(2, 'complete', '✓ Public keys stored in database');
    
    await new Promise(r => setTimeout(r, 600));
    
    // Step 3: MITM Attack
    updateStep(3, 'active');
    await new Promise(r => setTimeout(r, 800));
    const compromised = performMitmKeyReplacement(db, 'alice', newUsers.mallory.publicKey);
    setCompromisedDb(compromised);
    updateStep(3, 'complete', "⚠️ Alice's key replaced with Mallory's!");
    
    await new Promise(r => setTimeout(r, 600));
    
    // Step 4: Bob Encrypts
    updateStep(4, 'active');
    await new Promise(r => setTimeout(r, 500));
    const fakeAliceKey = compromised['alice'];
    const encrypted = await encryptWithKey(message, newUsers.bob.privateKey, fakeAliceKey);
    setEncryptedData(encrypted);
    updateStep(4, 'complete', '✓ Message encrypted using compromised key');
    
    await new Promise(r => setTimeout(r, 600));
    
    // Step 5: Mallory Decrypts
    updateStep(5, 'active');
    await new Promise(r => setTimeout(r, 500));
    const malloryDecrypt = await decryptWithKey(encrypted, newUsers.mallory.privateKey, newUsers.bob.publicKey);
    setMalloryResult(malloryDecrypt);
    updateStep(5, 'complete', malloryDecrypt.success ? `✓ Decrypted: "${malloryDecrypt.message}"` : '✗ Failed');
    
    await new Promise(r => setTimeout(r, 600));
    
    // Step 6: Alice Fails
    updateStep(6, 'active');
    await new Promise(r => setTimeout(r, 500));
    const aliceDecrypt = await decryptWithKey(encrypted, newUsers.alice.privateKey, newUsers.bob.publicKey);
    setAliceResult(aliceDecrypt);
    updateStep(6, 'complete', aliceDecrypt.success ? '✓ Decrypted!' : '✗ FAILED - Wrong shared secret!');
  };

  return (
    <div style={styles.container}>
      {/* Header */}
      <header style={styles.header}>
        <h1 style={styles.title}>🔓 Man-in-the-Middle Attack Demo</h1>
        <p style={styles.subtitle}>
          Demonstrating how a compromised server can intercept encrypted messages
        </p>
      </header>

      {/* Warning Banner */}
      <div style={styles.warningBanner}>
        <strong style={{ color: '#f87171' }}>⚠️ Security Vulnerability Demo</strong>
        <p style={{ margin: '0.5rem 0 0 0', color: '#9ca3af', fontSize: '0.9rem' }}>
          This demonstrates why trusting the server for public key exchange is dangerous.
          If the database is compromised, an attacker can replace public keys and read all messages!
        </p>
      </div>

      {/* Main Controls */}
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <button 
          style={styles.attackButton}
          onClick={runAllSteps}
          onMouseOver={(e) => e.currentTarget.style.opacity = '0.9'}
          onMouseOut={(e) => e.currentTarget.style.opacity = '1'}
        >
          🚨 Run Full Attack Simulation
        </button>
        <button 
          style={{ ...styles.button, marginLeft: '1rem' }}
          onClick={resetDemo}
        >
          🔄 Reset Demo
        </button>
      </div>

      {/* Grid Layout */}
      <div style={styles.grid}>
        {/* Alice Card */}
        <div style={styles.userCard('#4ade80')}>
          <h3 style={styles.cardTitle}>
            <span style={{ fontSize: '1.5rem' }}>👩</span>
            Alice (Sender)
          </h3>
          {users ? (
            <>
              <div style={styles.label}>Public Key:</div>
              <div style={styles.keyBox}>{users.alice.publicKey.substring(0, 32)}...</div>
              <div style={styles.label}>Private Key:</div>
              <div style={styles.keyBox}>[HIDDEN - 32 bytes]</div>
              {aliceResult && (
                <div style={styles.result(aliceResult.success)}>
                  <strong>Decryption Attempt:</strong><br/>
                  {aliceResult.message}
                </div>
              )}
            </>
          ) : (
            <p style={{ color: '#6b7280' }}>Waiting for key generation...</p>
          )}
        </div>

        {/* Database Card */}
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>
            <span style={{ fontSize: '1.5rem' }}>🗄️</span>
            Server Database
          </h3>
          {Object.keys(database).length > 0 ? (
            <>
              <table style={styles.databaseTable}>
                <thead>
                  <tr>
                    <th style={styles.th}>User</th>
                    <th style={styles.th}>Public Key</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(compromisedDb || database).map(([user, key]) => (
                    <tr key={user}>
                      <td style={styles.td}>{user}</td>
                      <td style={{
                        ...styles.td,
                        ...(compromisedDb && user === 'alice' ? styles.compromised : {})
                      }}>
                        {key.substring(0, 20)}...
                        {compromisedDb && user === 'alice' && (
                          <span style={{ marginLeft: '0.5rem' }}>🔴 MALLORY'S KEY!</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <p style={{ color: '#6b7280' }}>Database empty...</p>
          )}
        </div>

        {/* Bob Card */}
        <div style={styles.userCard('#60a5fa')}>
          <h3 style={styles.cardTitle}>
            <span style={{ fontSize: '1.5rem' }}>👨</span>
            Bob (Recipient)
          </h3>
          {users ? (
            <>
              <div style={styles.label}>Public Key:</div>
              <div style={styles.keyBox}>{users.bob.publicKey.substring(0, 32)}...</div>
              <div style={styles.label}>Private Key:</div>
              <div style={styles.keyBox}>[HIDDEN - 32 bytes]</div>
              <div style={styles.label}>Message to Send:</div>
              <div style={styles.messageBox}>
                "{message}"
              </div>
              {encryptedData && (
                <div style={{ marginTop: '0.5rem' }}>
                  <div style={styles.label}>Encrypted (Ciphertext):</div>
                  <div style={styles.keyBox}>{encryptedData.ciphertext.substring(0, 40)}...</div>
                </div>
              )}
            </>
          ) : (
            <p style={{ color: '#6b7280' }}>Waiting for key generation...</p>
          )}
        </div>

        {/* Mallory Card */}
        <div style={{ ...styles.userCard('#f87171'), gridColumn: 'span 1' }}>
          <h3 style={styles.cardTitle}>
            <span style={{ fontSize: '1.5rem' }}>😈</span>
            Mallory (Attacker)
          </h3>
          {users ? (
            <>
              <div style={styles.label}>Public Key (Will Replace Alice's):</div>
              <div style={styles.keyBox}>{users.mallory.publicKey.substring(0, 32)}...</div>
              <div style={styles.label}>Private Key:</div>
              <div style={styles.keyBox}>[HIDDEN - 32 bytes]</div>
              {malloryResult && (
                <div style={styles.result(malloryResult.success)}>
                  <strong>🎯 Intercepted Message:</strong><br/>
                  {malloryResult.message}
                </div>
              )}
            </>
          ) : (
            <p style={{ color: '#6b7280' }}>Waiting to attack...</p>
          )}
        </div>

        {/* Attack Steps */}
        <div style={{ ...styles.card, gridColumn: 'span 2' }}>
          <h3 style={styles.cardTitle}>
            <span style={{ fontSize: '1.5rem' }}>📝</span>
            Attack Flow Steps
          </h3>
          <ul style={styles.stepList}>
            {steps.map((step) => (
              <li key={step.step} style={styles.step(step.status)}>
                <span style={styles.stepNumber(step.status)}>{step.step}</span>
                <strong>{step.title}</strong>
                <p style={{ margin: '0.25rem 0 0 2rem', color: '#9ca3af', fontSize: '0.875rem' }}>
                  {step.description}
                </p>
                {step.result && (
                  <p style={{ 
                    margin: '0.5rem 0 0 2rem', 
                    color: step.result.includes('✓') ? '#4ade80' : '#f87171',
                    fontWeight: '600',
                    fontSize: '0.875rem'
                  }}>
                    {step.result}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Explanation */}
      <div style={{ ...styles.card, maxWidth: '1400px', margin: '2rem auto' }}>
        <h3 style={styles.cardTitle}>💡 Why This Attack Works</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
          <div>
            <h4 style={{ color: '#f87171', marginBottom: '0.5rem' }}>The Problem</h4>
            <ul style={{ paddingLeft: '1.25rem', lineHeight: '1.8', color: '#9ca3af' }}>
              <li>Public keys are stored on a centralized server</li>
              <li>Users trust the server to provide correct public keys</li>
              <li>No verification that a public key actually belongs to who it claims</li>
              <li>If database is compromised, keys can be swapped silently</li>
            </ul>
          </div>
          <div>
            <h4 style={{ color: '#4ade80', marginBottom: '0.5rem' }}>The Solution</h4>
            <ul style={{ paddingLeft: '1.25rem', lineHeight: '1.8', color: '#9ca3af' }}>
              <li>Store public keys on a blockchain (immutable)</li>
              <li>Use digital signatures (EIP-712) to verify key ownership</li>
              <li>Verify key fingerprints out-of-band</li>
              <li>Implement certificate transparency / key pinning</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
