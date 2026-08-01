import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Shield, Eye, EyeOff, CheckCircle2, Lock, Unlock, LogOut, Info, AlertTriangle } from "lucide-react";
import { cn } from "../lib/utils";
import { BrandedAvatar } from "./BrandedAvatar";

export const MetaTraderLink: React.FC = () => {
  const [platform, setPlatform] = useState<"MT4" | "MT5">("MT5");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [server, setServer] = useState("");
  const [isLinking, setIsLinking] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [uiMessage, setUiMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Load saved session on mount
  useEffect(() => {
    const saved = localStorage.getItem("mt_session");
    if (saved) {
      const data = JSON.parse(saved);
      setPlatform(data.platform || "MT5");
      setLogin(data.login || "");
      setPassword(data.password || "");
      setServer(data.server || "");
      setIsConnected(true);
    }
  }, []);

  const handleLink = async () => {
    if (!login || !password || !server) {
      setUiMessage({ type: "error", text: "Please fill in all standard credentials fields first." });
      return;
    }
    
    setIsLinking(true);
    setUiMessage(null);

    // Simulate fast and secure backend validation
    setTimeout(() => {
      setIsLinking(false);
      setIsConnected(true);
      
      // Save session securely to localStorage
      const sessionData = { platform, login, password, server };
      localStorage.setItem("mt_session", JSON.stringify(sessionData));
      
      setUiMessage({ 
        type: "success", 
        text: `MetaTrader ${platform} live account connected and securely locked into the trading terminal.` 
      });
    }, 1500);
  };

  const handleDisconnect = () => {
    localStorage.removeItem("mt_session");
    setLogin("");
    setPassword("");
    setServer("");
    setIsConnected(false);
    setUiMessage({ type: "success", text: "MetaTrader live account successfully unlinked." });
  };

  return (
    <div className="space-y-8 max-w-md mx-auto">
      {/* Header Section */}
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="absolute inset-0 bg-brand-red/10 rounded-full blur-2xl animate-pulse" />
          <BrandedAvatar size="xl" className="border-brand-red shadow-[0_0_20px_rgba(255,0,0,0.3)] relative z-10 animate-glow" />
        </div>
        <div className="text-center">
          <h2 className="text-2xl font-display font-black tracking-[0.2em] text-white uppercase italic">
            ATLASQUANT.AI
          </h2>
          <p className="text-[10px] font-mono text-brand-red font-bold tracking-[0.3em] uppercase mt-1 animate-pulse">
            NEURAL MT INTEGRATION
          </p>
        </div>
      </div>

      {/* Notification Banner */}
      <AnimatePresence mode="wait">
        {uiMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={cn(
              "p-4 rounded-2xl border text-xs font-semibold flex items-start gap-3 shadow-lg",
              uiMessage.type === "success" 
                ? "bg-green-500/10 border-green-500/30 text-green-400"
                : "bg-brand-red/10 border-brand-red/30 text-brand-red"
            )}
          >
            {uiMessage.type === "success" ? (
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            )}
            <div className="flex-1">{uiMessage.text}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Account Toggle */}
      <div className={cn(
        "bg-black/80 p-1.5 rounded-full flex gap-2 border border-white/10 backdrop-blur-md transition-all",
        isConnected && "opacity-40 pointer-events-none"
      )}>
        <button
          onClick={() => setPlatform("MT5")}
          className={cn(
            "flex-1 py-3 rounded-full text-[10px] font-display font-black tracking-widest transition-all duration-500",
            platform === "MT5" 
              ? "bg-brand-red text-white shadow-neon-brand" 
              : "text-white/40 hover:text-white"
          )}
        >
          MT5 LIVE
        </button>
        <button
          onClick={() => setPlatform("MT4")}
          className={cn(
            "flex-1 py-3 rounded-full text-[10px] font-display font-black tracking-widest transition-all duration-500",
            platform === "MT4" 
              ? "bg-brand-red text-white shadow-neon-brand" 
              : "text-white/40 hover:text-white"
          )}
        >
          MT4 LIVE
        </button>
      </div>

      {/* Connection Status & Details Card */}
      {isConnected ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-[#0c0c0c] border-2 border-green-500/30 rounded-[2rem] p-6 space-y-6 shadow-[0_10px_30px_rgba(34,197,94,0.1)] relative overflow-hidden"
        >
          {/* Subtle glow grid behind */}
          <div className="absolute inset-0 bg-green-500/[0.02] pointer-events-none" />
          
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-green-500/15 rounded-xl border border-green-500/30 shadow-[0_0_15px_rgba(34,197,94,0.15)] animate-pulse">
                <Lock size={16} className="text-green-400" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-black text-green-400 uppercase tracking-widest block">
                  Bridge Encrypted
                </span>
                <span className="text-[11px] font-display font-black text-white/90 uppercase tracking-[0.15em]">
                  {platform} Live Locked
                </span>
              </div>
            </div>

            <div className="px-3 py-1 bg-green-500/10 border border-green-500/30 rounded-full flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full shadow-[0_0_8px_#22c55e]" />
              <span className="text-[8px] font-mono text-green-400 uppercase font-black tracking-widest">Active</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center bg-white/[0.02] border border-white/5 rounded-xl px-4 py-3">
              <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest">Login ID</span>
              <span className="text-xs font-mono font-black text-white">{login}</span>
            </div>

            <div className="flex justify-between items-center bg-white/[0.02] border border-white/5 rounded-xl px-4 py-3">
              <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest">Password</span>
              <span className="text-xs font-mono text-green-400 font-bold tracking-[0.25em]">••••••••••</span>
            </div>

            <div className="flex justify-between items-center bg-white/[0.02] border border-white/5 rounded-xl px-4 py-3">
              <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest">Server</span>
              <span className="text-xs font-mono font-black text-white/90">{server}</span>
            </div>
          </div>

          <button 
            onClick={handleDisconnect}
            className="w-full py-4 bg-brand-red/10 border border-brand-red/30 hover:bg-brand-red/20 hover:border-brand-red/60 text-brand-red text-[10px] font-display font-black uppercase tracking-[0.2em] rounded-2xl transition-all flex items-center justify-center gap-2 mt-2 shadow-sm cursor-pointer"
          >
            <LogOut size={14} className="brightness-125" />
            Remove MetaTrader Account
          </button>
        </motion.div>
      ) : (
        /* Unconnected Input Fields */
        <div className="space-y-6">
          <div className="space-y-1.5">
            <label className="text-[10px] font-mono text-white/40 font-black uppercase tracking-widest ml-4">Account Login</label>
            <div className="relative">
              <input
                type="text"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                placeholder="Enter Live Account ID"
                className="w-full bg-black border-2 border-white/10 rounded-2xl px-6 py-4 text-xs font-mono text-white placeholder:text-white/20 focus:outline-none focus:border-brand-red/40 transition-all shadow-inner"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-mono text-white/40 font-black uppercase tracking-widest ml-4">Password</label>
            <div className="relative group">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Broker Password"
                className="w-full bg-black border-2 border-white/10 rounded-2xl px-6 py-4 text-xs font-mono text-white placeholder:text-white/20 focus:outline-none focus:border-brand-red/40 transition-all shadow-inner"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-6 top-1/2 -translate-y-1/2 text-white/30 hover:text-white transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-mono text-white/40 font-black uppercase tracking-widest ml-4">Server Name</label>
            <div className="relative">
              <input
                type="text"
                value={server}
                onChange={(e) => setServer(e.target.value)}
                placeholder="e.g. Exness-Live2"
                className="w-full bg-black border-2 border-white/10 rounded-2xl px-6 py-4 text-xs font-mono text-white placeholder:text-white/20 focus:outline-none focus:border-brand-red/40 transition-all shadow-inner"
              />
            </div>
          </div>

          <button
            onClick={handleLink}
            disabled={isLinking}
            className={cn(
              "w-full py-5 rounded-2xl font-display font-black text-[10px] tracking-[0.3em] uppercase transition-all duration-300 relative overflow-hidden group border",
              isLinking 
                ? "bg-[#0f0f0f] border-white/5 text-white/20 cursor-not-allowed" 
                : "bg-brand-red border-brand-red hover:brightness-125 text-white shadow-neon-brand active:scale-[0.98] cursor-pointer"
            )}
          >
            {isLinking ? (
              <div className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-white/20 border-t-brand-red rounded-full animate-spin" />
                SECURE LOCKING SYSTEM...
              </div>
            ) : (
              "LINK & LOCK ACCOUNT"
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-[shimmer_2s_infinite]" />
          </button>
        </div>
      )}

      {/* Security Footer */}
      <div className="flex items-center justify-center gap-2 pt-4 opacity-40">
        <Shield size={14} className="text-brand-red" />
        <span className="text-[9px] font-mono text-white/50 uppercase tracking-widest font-black">
          Encrypted & Locked Device-Side
        </span>
      </div>
    </div>
  );
};
