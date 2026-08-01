import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { KeyRound, Lock, AlertCircle } from "lucide-react";
import { cn } from "../lib/utils";

interface LicenseGateProps {
  onSuccess: () => void;
}

export const LicenseGate: React.FC<LicenseGateProps> = ({ onSuccess }) => {
  const [license, setLicense] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/verify-license", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ licenseKey: license }),
      });

      const data = await res.json();
      if (data.success) {
        onSuccess();
      } else {
        setError("Invalid license key. Please enter a valid license key to continue.");
      }
    } catch (err) {
      setError("Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-neutral-900 border border-neutral-800 rounded-2xl p-8 shadow-2xl"
      >
        <div className="flex justify-center mb-6">
          <div className="h-20 w-20 bg-brand-red/10 rounded-full flex items-center justify-center border border-brand-red/30 shadow-neon-red">
            <Lock className="text-brand-red h-10 w-10" />
          </div>
        </div>

        <h1 className="text-3xl font-display font-black text-center text-white mb-2 italic">LICENSE VERIFICATION</h1>
        <p className="text-neutral-500 text-center text-xs uppercase tracking-widest mb-8 font-mono">
          Enter code to engage FX Signals Pro Scanner
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-neutral-600" />
            <input
              type="text"
              value={license}
              onChange={(e) => setLicense(e.target.value)}
              placeholder="TERMINAL-KEY-0000"
              className={cn(
                "w-full bg-neutral-950 border rounded-xl py-4 pl-10 pr-4 text-white font-mono focus:outline-none focus:ring-2 transition-all placeholder:text-neutral-800",
                error ? "border-brand-red focus:ring-brand-red/20 text-brand-red" : "border-neutral-800 focus:ring-brand-red/20"
              )}
            />
          </div>

          <AnimatePresence>
            {error && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2 text-brand-red text-[10px] uppercase font-mono bg-brand-red/5 p-3 rounded-lg border border-brand-red/20"
              >
                <AlertCircle className="h-4 w-4" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-red hover:bg-brand-red/80 text-white font-display font-black py-4 rounded-xl transition-all disabled:opacity-50 shadow-neon-red uppercase tracking-widest"
          >
            {loading ? "ESTABLISHING..." : "VERIFY ENCRYPTION"}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-[10px] text-neutral-700 uppercase tracking-[0.4em] font-mono">
            Security Gate v{new Date().getFullYear()}.4.0
          </p>
        </div>
      </motion.div>
    </div>
  );
};
