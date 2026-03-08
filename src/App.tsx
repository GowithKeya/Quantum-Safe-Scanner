import React, { useState } from 'react';
import { Shield, ShieldAlert, ShieldCheck, Search, Server, Lock, Key, FileText, Loader2 } from 'lucide-react';
import { analyzeScanResults } from './services/geminiService';
import Markdown from 'react-markdown';
import clsx from 'clsx';
import { motion, AnimatePresence } from 'framer-motion';

export default function App() {
  const [domain, setDomain] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domain) return;

    setIsScanning(true);
    setError(null);
    setScanResult(null);
    setAnalysis(null);

    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ domain }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to scan domain');
      }

      const data = await res.json();
      setScanResult(data);

      // Analyze with Gemini
      const analysisResult = await analyzeScanResults(data);
      setAnalysis(analysisResult);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsScanning(false);
    }
  };

  const isQuantumSafe = analysis?.includes('[STATUS: QUANTUM-SAFE]');
  const cleanAnalysis = analysis?.replace(/\*\*\[STATUS: (QUANTUM-SAFE|VULNERABLE)\]\*\*/g, '').trim();

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans">
      {/* Header */}
      <header className="border-b border-[#141414] bg-white p-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Quantum-Safe Scanner</h1>
              <p className="text-sm opacity-70 font-mono">Cryptographic Bill of Materials (CBOM) Generator</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Scanner Input & Raw Results */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#141414] p-6 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Search className="w-5 h-5" />
              Scan Target
            </h2>
            <form onSubmit={handleScan} className="space-y-4">
              <div>
                <label htmlFor="domain" className="block text-sm font-bold mb-2 uppercase tracking-wider">
                  Domain / URL
                </label>
                <input
                  type="url"
                  id="domain"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full border border-[#141414] p-3 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#141414]"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={isScanning}
                className="w-full bg-[#141414] text-white p-3 font-bold uppercase tracking-wider hover:bg-opacity-90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isScanning ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Scanning...
                  </>
                ) : (
                  'Initiate Scan'
                )}
              </button>
            </form>
            {error && (
              <div className="mt-4 p-3 bg-red-100 border border-red-500 text-red-700 text-sm font-mono">
                Error: {error}
              </div>
            )}
          </div>

          <AnimatePresence mode="wait">
            {scanResult && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-white border border-[#141414] p-6 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]"
              >
                <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Server className="w-5 h-5" />
                  Raw Scan Data
                </h2>
                <div className="space-y-4 font-mono text-sm">
                  <div className="grid grid-cols-3 gap-2 border-b border-[#141414] pb-2">
                    <span className="font-bold opacity-70 uppercase text-xs">Protocol</span>
                    <span className="col-span-2">{scanResult.protocol}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 border-b border-[#141414] pb-2">
                    <span className="font-bold opacity-70 uppercase text-xs">Cipher Suite</span>
                    <span className="col-span-2 break-all">{scanResult.cipher.name}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 border-b border-[#141414] pb-2">
                    <span className="font-bold opacity-70 uppercase text-xs">Key Exchange</span>
                    <span className="col-span-2">
                      {scanResult.ephem ? `${scanResult.ephem.type} (${scanResult.ephem.size} bits)` : 'N/A'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 border-b border-[#141414] pb-2">
                    <span className="font-bold opacity-70 uppercase text-xs">Certificate</span>
                    <span className="col-span-2 break-all">
                      {scanResult.cert.subject?.CN || 'Unknown'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 border-b border-[#141414] pb-2">
                    <span className="font-bold opacity-70 uppercase text-xs">Issuer</span>
                    <span className="col-span-2 break-all">
                      {scanResult.cert.issuer?.CN || scanResult.cert.issuer?.O || 'Unknown'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 border-b border-[#141414] pb-2">
                    <span className="font-bold opacity-70 uppercase text-xs">Valid From</span>
                    <span className="col-span-2">
                      {new Date(scanResult.cert.valid_from).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 border-b border-[#141414] pb-2">
                    <span className="font-bold opacity-70 uppercase text-xs">Valid To</span>
                    <span className="col-span-2">
                      {new Date(scanResult.cert.valid_to).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 border-b border-[#141414] pb-2">
                    <span className="font-bold opacity-70 uppercase text-xs">Fingerprint</span>
                    <span className="col-span-2 break-all text-[10px]">
                      {scanResult.cert.fingerprint}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <span className="font-bold opacity-70 uppercase text-xs">Public Key</span>
                    <span className="col-span-2">
                      {scanResult.cert.pubkeyAlgorithm} ({scanResult.cert.bits} bits)
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Column: Analysis & CBOM */}
        <div className="lg:col-span-7 space-y-6">
          <AnimatePresence mode="wait">
            {isScanning ? (
              <motion.div
                key="scanning"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white border border-[#141414] p-12 flex flex-col items-center justify-center text-center shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] min-h-[400px]"
              >
                <Loader2 className="w-12 h-12 animate-spin mb-4" />
                <h3 className="text-xl font-bold mb-2">Analyzing Cryptographic Profile</h3>
                <p className="font-mono text-sm opacity-70">Generating CBOM and assessing quantum vulnerability...</p>
              </motion.div>
            ) : analysis ? (
              <motion.div
                key="analysis"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-[#141414] p-6 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]"
              >
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#141414]">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <FileText className="w-6 h-6" />
                    Analysis Report
                  </h2>
                  <div className={clsx(
                    "px-4 py-2 font-bold text-sm uppercase tracking-wider border flex items-center gap-2",
                    isQuantumSafe ? "bg-green-100 border-green-600 text-green-800" : "bg-red-100 border-red-600 text-red-800"
                  )}>
                    {isQuantumSafe ? (
                      <><ShieldCheck className="w-4 h-4" /> PQC Ready</>
                    ) : (
                      <><ShieldAlert className="w-4 h-4" /> Vulnerable</>
                    )}
                  </div>
                </div>
                <div className="prose prose-sm max-w-none font-sans">
                  <div className="markdown-body">
                    <Markdown>{cleanAnalysis}</Markdown>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-[#E4E3E0] border-2 border-dashed border-[#141414] p-12 flex flex-col items-center justify-center text-center opacity-50 min-h-[400px]"
              >
                <Shield className="w-16 h-16 mb-4" />
                <h3 className="text-xl font-bold mb-2">Awaiting Target</h3>
                <p className="font-mono text-sm">Enter a domain to generate a Cryptographic Bill of Materials.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
