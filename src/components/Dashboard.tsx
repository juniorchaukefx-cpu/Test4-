import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Upload, Camera, Play, History, TrendingUp, TrendingDown, Clock, Info, ChevronRight, Menu, BarChart2, Maximize, Minimize, Zap } from "lucide-react";
import { cn } from "../lib/utils";
import { analyzeCharts, AnalysisResult } from "../services/geminiService";
import { auth, db, handleFirestoreError, OperationType } from "../lib/firebase";
import { collection, addDoc, query, where, orderBy, onSnapshot, serverTimestamp, doc, updateDoc } from "firebase/firestore";
import { User } from "firebase/auth";
import { ThunderstormBackground } from "./ThunderstormBackground";
import { Sidebar } from "./Sidebar";
import { AIAvatar } from "./AIAvatar";
import { ControlPanel, RobotList } from "./HomeUI";
import { SettingsView } from "./SettingsView";

import { BrandedAvatar } from "./BrandedAvatar";
import { MetaTraderLink } from "./MetaTraderLink";
import { AICoach } from "./AICoach";
import { AutoExecutionEngine } from "./AutoExecutionEngine";
import { validateAndExecuteTrade } from "../utils/autoExecutionBridge";

interface DashboardProps {
  user: User | null;
  authStatus: "connecting" | "local" | "secure";
  authError: string | null;
  onRefreshAuth?: () => void;
}

type View = "home" | "metatrader" | "execution" | "settings" | "history" | "scanner";

export const Dashboard: React.FC<DashboardProps> = ({ user, authStatus, authError, onRefreshAuth }) => {
  const [activeView, setActiveView] = useState<View>("home");
  const [stormIntensity, setStormIntensity] = useState<"low" | "medium" | "high">("medium");
  const [bgEnabled, setBgEnabled] = useState(true);
  const [videoBg, setVideoBg] = useState("None");
  const [themeColor, setThemeColor] = useState("red");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [overlayOpacity, setOverlayOpacity] = useState(0.15);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  const [images, setImages] = useState<(string | null)[]>([null, null, null, null, null, null]);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [executionReport, setExecutionReport] = useState<string | null>(null);
  const [tradeHistory, setTradeHistory] = useState<any[]>([]);
  const fileInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const themeConfig: Record<string, { hex: string, glow: string }> = {
    red: { hex: "#ff0000", glow: "rgba(255, 0, 0, 0.4)" },
    blue: { hex: "#1d4ed8", glow: "rgba(29, 78, 216, 0.4)" },
    teal: { hex: "#0d9488", glow: "rgba(13, 148, 136, 0.4)" },
    purple: { hex: "#7e22ce", glow: "rgba(126, 34, 206, 0.4)" },
    yellow: { hex: "#eab308", glow: "rgba(234, 179, 8, 0.4)" },
    orange: { hex: "#ea580c", glow: "rgba(234, 88, 12, 0.4)" },
    white: { hex: "#ffffff", glow: "rgba(255, 255, 255, 0.4)" },
    cyan: { hex: "#06b6d4", glow: "rgba(6, 182, 212, 0.4)" },
  };

  useEffect(() => {
    const config = themeConfig[themeColor] || themeConfig.red;
    document.documentElement.style.setProperty('--accent-color', config.hex);
    document.documentElement.style.setProperty('--brand-glow', config.glow);
  }, [themeColor]);

  const TIMEFRAMES = ["H4", "H1", "M30", "M15", "M5", "M1"];

  useEffect(() => {
    if (authStatus === "secure" && user) {
      const q = query(collection(db, "trades"), where("userId", "==", user.uid), orderBy("timestamp", "desc"));
      const unsubscribe = onSnapshot(q, (sn) => {
        setTradeHistory(sn.docs.map(d => ({ id: d.id, ...d.data() })));
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, "trades");
        if (error.code === 'unavailable') {
          console.warn("Switching to Local Cache for Trade History.");
          try {
            setTradeHistory(JSON.parse(localStorage.getItem("guest_trades") || "[]"));
          } catch (e) {
            setTradeHistory([]);
          }
        }
      });
      return () => unsubscribe();
    } else {
      try {
        setTradeHistory(JSON.parse(localStorage.getItem("guest_trades") || "[]"));
      } catch (e) {
        setTradeHistory([]);
      }
    }
  }, [user, authStatus]);

  const handleImageUpload = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const newImages = [...images];
        newImages[index] = reader.result as string;
        setImages(newImages);
      };
      reader.readAsDataURL(file);
    }
  };

  const startAnalysis = async () => {
    const uploaded = images.filter((img): img is string => img !== null);
    if (uploaded.length < 6) return alert("Please upload all 6 timeframes.");
    setAnalyzing(true);
    
    const timeout = setTimeout(() => {
      if (analyzing) {
        setAnalyzing(false);
        console.warn("Neural Link Timeout. Check connection.");
      }
    }, 45000);

    try {
      setExecutionReport(null);
      const analysisJson = await analyzeCharts(uploaded);
      clearTimeout(timeout);
      
      setResult(analysisJson);

      // Trigger Auto-Execution Sequence
      if (analysisJson && (analysisJson.decision === "BUY" || analysisJson.decision === "SELL")) {
        const attempt = validateAndExecuteTrade({
          symbol: analysisJson.symbol,
          decision: analysisJson.decision,
          entryZone: analysisJson.entryZone,
          stopLoss: analysisJson.stopLoss,
          takeProfit: analysisJson.takeProfit,
          confidenceScore: analysisJson.confidenceScore,
          tradeExplanation: analysisJson.tradeExplanation
        });
        
        if (attempt.executed) {
          setExecutionReport(`Executed automatically: ${attempt.reason}`);
        } else {
          setExecutionReport(`Standby: ${attempt.reason}`);
        }
      }
    } catch (err) {
      clearTimeout(timeout);
      console.error("Scanner Error:", err);
      alert("Scanner failed to map neural path. Ensure images are clear.");
    } finally {
      setAnalyzing(false);
    }
  };

  const logTrade = async () => {
    if (!result) return;
    try {
      const tradeData = {
        symbol: result.symbol || "UNKNOWN",
        type: result.decision || "WAIT",
        marketBias: result.marketBias,
        structureAnalysis: result.structureAnalysis,
        liquidityAnalysis: result.liquidityAnalysis,
        keyZonesAnalysis: result.keyZonesAnalysis,
        entryZone: result.entryZone,
        stopLoss: result.stopLoss || 0,
        takeProfit: result.takeProfit || 0,
        riskRating: result.riskRating,
        confidenceScore: result.confidenceScore || 0,
        confirmationTrigger: result.confirmationTrigger,
        tradeExplanation: result.tradeExplanation,
        timestamp: new Date().toISOString(),
        userId: user?.uid || "guest"
      };
      if (authStatus === "secure" && user) {
        try {
          await addDoc(collection(db, "trades"), { ...tradeData, timestamp: serverTimestamp() });
        } catch (err: any) {
          handleFirestoreError(err, OperationType.WRITE, "trades");
          if (err.code === 'unavailable') {
            const existing = JSON.parse(localStorage.getItem("guest_trades") || "[]");
            const updated = [tradeData, ...existing];
            localStorage.setItem("guest_trades", JSON.stringify(updated.slice(0, 50)));
          } else {
            throw err;
          }
        }
      } else {
        const existing = JSON.parse(localStorage.getItem("guest_trades") || "[]");
        const updated = [tradeData, ...existing];
        localStorage.setItem("guest_trades", JSON.stringify(updated.slice(0, 50)));
        setTradeHistory(updated);
      }
      alert("Trade logged!");
    } catch (err) {
      console.error("Failed to log trade:", err);
      alert("Failed to log trade to journal.");
    }
  };

  const executeTradeInstantly = () => {
    if (!result) return;
    const outcome = validateAndExecuteTrade({
      symbol: result.symbol,
      decision: result.decision,
      entryZone: result.entryZone,
      stopLoss: result.stopLoss,
      takeProfit: result.takeProfit,
      confidenceScore: result.confidenceScore,
      tradeExplanation: result.tradeExplanation
    }, true); // force manual confirmation

    if (outcome.executed) {
      setExecutionReport(`Executed successfully: ${outcome.reason}`);
      alert(`Trade successfully sent to MetaTrader: ${outcome.reason}`);
    } else {
      setExecutionReport(`Execution failed: ${outcome.reason}`);
      alert(`MetaTrader Bridge Rejected: ${outcome.reason}`);
    }
  };

  const formatPrice = (price: number | undefined | null, symbol: string = "") => {
    if (price === undefined || price === null) return "MARKET";
    const isJpy = String(symbol || "").toUpperCase().includes("JPY");
    return price.toFixed(isJpy ? 3 : 5);
  };

  const saveFcmToken = async (token: string) => {
    if (!user || authStatus !== "secure") return;
    try {
      await updateDoc(doc(db, "users", user.uid), {
        fcmToken: token
      });
      console.log("FCM Token saved to profile.");
    } catch (err) {
      console.error("Failed to save FCM token:", err);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((e) => {
        console.error(`Error attempting to enable full-screen mode: ${e.message} (${e.name})`);
      });
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  useEffect(() => {
    const handleFSChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFSChange);
    return () => document.removeEventListener('fullscreenchange', handleFSChange);
  }, []);

  const renderContent = () => {
    switch (activeView) {
      case "home":
        return (
          <div className="space-y-12 pb-20">
            <AIAvatar />
            <ControlPanel onPairsClick={() => setActiveView("scanner")} />
            <RobotList />
            <div className="flex justify-center mt-12">
              <button 
                onClick={() => setActiveView("scanner")}
                className="cyber-button flex items-center gap-2"
              >
                Launch AI Scanner <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      case "settings":
        return (
          <SettingsView 
            intensity={stormIntensity}
            onIntensityChange={setStormIntensity}
            bgEnabled={bgEnabled}
            onBgToggle={setBgEnabled}
            videoBg={videoBg}
            onVideoBgChange={setVideoBg}
            authStatus={authStatus}
            onRefreshAuth={onRefreshAuth}
            onSaveToken={saveFcmToken}
            overlayOpacity={overlayOpacity}
            onOverlayOpacityChange={setOverlayOpacity}
          />
        );
      case "scanner":
        return (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-3 flex justify-between items-center mb-4">
               <button onClick={() => setActiveView("home")} className="text-xs text-neutral-500 hover:text-white transition-colors">← Back to Hub</button>
            </div>
            <section className="lg:col-span-2 space-y-6 relative">
              {analyzing && (
                <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm rounded-3xl flex flex-col items-center justify-center border-2 border-brand-red/30">
                  <div className="relative w-24 h-24 mb-6">
                    <div className="absolute inset-0 border-4 border-brand-red/20 rounded-full" />
                    <motion.div 
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                      className="absolute inset-0 border-4 border-t-brand-red rounded-full shadow-neon-brand"
                    />
                  </div>
                  <h3 className="text-xl font-display font-black tracking-[0.2em] text-white animate-pulse">ENGAGING FX HUB</h3>
                  <p className="text-[10px] font-mono text-neutral-400 mt-2 uppercase tracking-widest">Neural Mapping in Progress...</p>
                </div>
              )}
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-display font-black tracking-tighter">AI SCANNER</h2>
                <span className="text-[10px] text-brand-red font-mono uppercase border border-brand-red/30 px-2 py-1 rounded">
                  {images.filter(i => i !== null).length}/6 Inputs
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {TIMEFRAMES.map((tf, idx) => (
                  <motion.div
                    key={tf}
                    whileHover={{ scale: 1.02 }}
                    className={cn(
                      "aspect-video border-2 border-dashed rounded-3xl flex flex-col items-center justify-center cursor-pointer relative overflow-hidden transition-all",
                      images[idx] ? "border-brand-red/50 bg-brand-red/10" : "border-white/20 hover:border-brand-red/40 bg-white/5"
                    )}
                    onClick={() => fileInputRefs.current[idx]?.click()}
                  >
                    {images[idx] ? (
                      <img src={images[idx]!} alt={tf} className="w-full h-full object-cover opacity-80" referrerPolicy="no-referrer" />
                    ) : (
                      <Upload className="h-6 w-6 text-neutral-400" />
                    )}
                    <div className="absolute top-3 left-3 bg-brand-red/20 backdrop-blur-md px-2 py-0.5 rounded text-[10px] font-display font-bold border border-brand-red/30 italic">
                      {tf}
                    </div>
                    <input type="file" className="hidden" ref={el => (fileInputRefs.current[idx] = el)} onChange={(e) => handleImageUpload(idx, e)} accept="image/*" />
                  </motion.div>
                ))}
              </div>
              <button
                onClick={startAnalysis}
                disabled={analyzing || images.some(img => img === null)}
                className={cn(
                  "w-full py-5 rounded-3xl flex items-center justify-center gap-3 font-display font-black text-xl transition-all",
                  analyzing ? "bg-neutral-900 text-neutral-600 animate-pulse" : "bg-brand-red hover:brightness-125 text-white shadow-neon-brand-strong active:scale-95"
                )}
              >
                {analyzing ? "ENGAGING FX HUB..." : "START ANALYSIS SCAN"}
              </button>
            </section>
            
            <aside className="space-y-6">
              <div className="cyber-card p-6 h-fit sticky top-6 border-brand-red/20 bg-brand-red/5">
                <h3 className="text-sm font-display font-bold uppercase tracking-[0.3em] mb-6 border-b border-white/5 pb-4">Analysis Result</h3>
                {result ? (
                   <div className="space-y-6">
                    <div className="flex justify-between items-center bg-white/5 p-4 rounded-2xl border border-white/5">
                      <div className={cn(
                        "text-2xl font-black px-4 py-1 rounded-lg italic",
                        result.decision === "BUY" ? "text-green-500 bg-green-500/10" : result.decision === "SELL" ? "text-brand-red bg-brand-red/10" : "text-yellow-500 bg-yellow-500/10"
                      )}>
                        {result.decision}
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] text-neutral-300 font-mono text-xs mb-1">MARKET BIAS</span>
                        <span className="text-sm font-display font-bold text-brand-red uppercase tracking-wider brightness-125">{result.marketBias || "Unknown"}</span>
                      </div>
                    </div>

                    {/* Analysis Breakdown */}
                    <div className="space-y-3">
                      <div className="bg-brand-red/5 border border-brand-red/20 p-4 rounded-2xl space-y-2">
                        <div className="flex items-center gap-2 text-brand-red text-[10px] font-black uppercase tracking-widest">
                          <BarChart2 className="h-3 w-3" />
                          Structure Analysis
                        </div>
                        <p className="text-[11px] text-white/90 font-mono leading-relaxed">
                          {result.structureAnalysis}
                        </p>
                      </div>

                      <div className="bg-white/5 border border-white/10 p-4 rounded-2xl space-y-2">
                        <div className="flex items-center gap-2 text-white/60 text-[10px] font-black uppercase tracking-widest">
                          <Info className="h-3 w-3" />
                          Liquidity Analysis
                        </div>
                        <p className="text-[11px] text-white/90 italic leading-relaxed">
                          {result.liquidityAnalysis}
                        </p>
                      </div>

                      <div className="bg-brand-red/5 border border-brand-red/20 p-4 rounded-2xl space-y-2">
                        <div className="flex items-center gap-2 text-brand-red text-[10px] font-black uppercase tracking-widest">
                          <TrendingUp className="h-3 w-3" />
                          Key Zones Intel
                        </div>
                        <p className="text-[11px] text-white/90 font-mono leading-relaxed">
                          {result.keyZonesAnalysis}
                        </p>
                      </div>

                      <div className="bg-white/5 border border-white/10 p-4 rounded-2xl space-y-2">
                        <div className="flex items-center gap-2 text-white/60 text-[10px] font-black uppercase tracking-widest">
                          <Play className="h-3 w-3" />
                          Confirmation Trigger
                        </div>
                        <p className="text-[11px] text-white/90 leading-relaxed">
                          {result.confirmationTrigger}
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-between items-center bg-white/5 p-4 rounded-2xl border border-white/5">
                      <div className="text-left">
                        <span className="block text-[10px] text-neutral-300 font-mono text-xs mb-1">ASSET</span>
                        <span className="text-xl font-display font-bold text-white">{result.symbol}</span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] text-neutral-300 font-mono text-xs mb-1">RISK RATING</span>
                        <span className={cn(
                          "text-sm font-display font-bold uppercase tracking-wider brightness-110",
                          result.riskRating === "LOW" ? "text-green-400" : result.riskRating === "MEDIUM" ? "text-yellow-400" : "text-brand-red"
                        )}>{result.riskRating}</span>
                      </div>
                    </div>

                    {/* Confidence Meter */}
                    <div className="bg-white/5 p-4 rounded-2xl border border-white/10 space-y-3">
                      <div className="flex justify-between items-center text-[10px] font-mono font-bold tracking-widest uppercase">
                        <span className="text-neutral-300">Confidence Rating</span>
                        <span className="text-brand-red brightness-125">
                          {result.confidenceScore}%
                        </span>
                      </div>
                      <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden border border-white/5">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${result.confidenceScore}%` }}
                          className="h-full bg-brand-red shadow-[0_0_10px_rgba(255,0,0,0.5)]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
                        <span className="block text-[9px] text-neutral-200 font-bold uppercase mb-1 tracking-widest opacity-90">Entry Zone</span>
                        <span className="font-mono text-[11px] text-white break-all">{result.entryZone}</span>
                      </div>
                      <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
                        <span className="block text-[9px] text-neutral-200 font-bold uppercase mb-1 tracking-widest opacity-90">Time</span>
                        <span className="font-mono text-sm text-neutral-300">{new Date().toLocaleTimeString()}</span>
                      </div>
                    </div>

                    <div className="bg-white/5 p-4 rounded-2xl border border-white/10 space-y-2">
                      <div className="text-[10px] text-neutral-200 font-black uppercase tracking-widest">Trade Explanation</div>
                      <p className="text-[11px] text-white/90 leading-relaxed">
                        {result.tradeExplanation}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-6 border-t border-white/10">
                      <div className="flex flex-col text-[11px] text-white gap-2 uppercase font-black tracking-widest">
                        <span>SL ZONE</span>
                        <span className="text-brand-red font-mono text-lg bg-brand-red/20 px-3 py-1.5 rounded-lg border border-brand-red/30 shadow-[0_0_15px_rgba(255,0,0,0.3)] brightness-110">
                          {formatPrice(result.stopLoss, result.symbol)}
                        </span>
                      </div>
                      <div className="flex flex-col text-[11px] text-white gap-2 uppercase font-black tracking-widest text-right">
                        <span>TP TARGET</span>
                        <span className="text-green-400 font-mono text-lg bg-green-500/20 px-3 py-1.5 rounded-lg border border-green-500/30 shadow-[0_0_15px_rgba(34,197,94,0.3)] brightness-110">
                          {formatPrice(result.takeProfit, result.symbol)}
                        </span>
                      </div>
                    </div>

                    {executionReport && (
                      <div className="p-4 rounded-2xl border bg-black/60 text-[10px] font-mono uppercase tracking-[0.05em] flex items-center gap-3 border-brand-red/30 text-brand-red shadow-neon-brand">
                        <Zap size={14} className="brightness-125 animate-pulse shrink-0 text-brand-red" />
                        <div className="flex-1 leading-normal">{executionReport}</div>
                      </div>
                    )}

                    <div className="space-y-3.5 pt-2">
                      <button 
                        onClick={executeTradeInstantly}
                        className="w-full py-4.5 bg-brand-red border border-brand-red hover:brightness-125 text-white text-[10px] font-display font-black uppercase tracking-[0.25em] rounded-2xl transition-all shadow-neon-brand duration-300"
                      >
                        🚀 Execute MetaTrader Order
                      </button>
                      
                      <button 
                        onClick={logTrade} 
                        className="w-full py-3 bg-white/5 border border-white/10 hover:bg-white/15 hover:border-white/25 text-white/70 hover:text-white text-[10px] font-display font-black uppercase tracking-[0.2em] rounded-xl transition-all duration-300"
                      >
                        Commit to Journal
                      </button>
                    </div>
                   </div>
                ) : (
                  <div className="py-20 text-center opacity-30">
                    <Clock className="h-12 w-12 mx-auto mb-4" />
                    <p className="text-xs font-mono uppercase tracking-widest">Awaiting Data Map</p>
                  </div>
                )}
              </div>
            </aside>
          </div>
        );
      case "history":
        return (
          <div className="space-y-8">
            <div className="flex justify-between items-center">
              <h2 className="text-3xl font-display font-black tracking-tighter uppercase italic">Signal Journal</h2>
              <button 
                onClick={() => setActiveView("home")}
                className="text-white/50 hover:text-white transition-colors text-xs uppercase tracking-widest"
              >
                Close Journal
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {tradeHistory.map((trade, idx) => (
                <div key={trade.id || idx} className="cyber-card p-6 border-white/5 hover:border-brand-red/30 transition-all">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                       <h4 className="text-xl font-display font-black tracking-tighter text-white">{trade.symbol}</h4>
                       <div className={cn(
                        "text-[10px] font-mono px-2 py-0.5 rounded font-bold mt-1 inline-block",
                        trade.type === "BUY" ? "bg-green-500/20 text-green-400" : trade.type === "SELL" ? "bg-brand-red/20 text-brand-red" : "bg-yellow-500/20 text-yellow-400"
                      )}>
                        {trade.type}
                      </div>
                      <div className="text-[10px] font-mono px-2 py-0.5 rounded font-bold mt-1 ml-2 inline-block bg-white/10 text-brand-red border border-brand-red/30 brightness-110">
                         {trade.marketBias}
                      </div>
                    </div>
                    <span className="text-[10px] text-neutral-600 font-mono">
                      {trade.timestamp?.toDate ? new Date(trade.timestamp.toDate()).toLocaleDateString() : 
                       trade.timestamp ? new Date(trade.timestamp).toLocaleDateString() : "Just Now"}
                    </span>
                  </div>

                  <div className="space-y-4 mb-4">
                    <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                      <div className="text-neutral-200 font-bold uppercase tracking-tighter brightness-110">
                        SL
                        <span className="text-brand-red block not-italic mt-1 text-base font-black border-l-2 border-brand-red pl-2 shadow-[0_0_10px_rgba(255,0,0,0.2)]">
                          {formatPrice(trade.stopLoss, trade.symbol)}
                        </span>
                      </div>
                      <div className="text-neutral-200 font-bold uppercase tracking-tighter text-right brightness-110">
                        TP
                        <span className="text-green-400 block not-italic mt-1 text-base font-black border-r-2 border-green-400 pr-2 shadow-[0_0_10px_rgba(34,197,94,0.2)]">
                          {formatPrice(trade.takeProfit, trade.symbol)}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 bg-white/10 rounded-xl border border-white/20 space-y-1">
                      <span className="text-[9px] uppercase font-bold text-neutral-300 tracking-widest">Entry Zone</span>
                      <p className="text-[10px] text-white font-mono">{trade.entryZone}</p>
                    </div>

                    <div className="p-3 bg-brand-red/10 rounded-xl border border-brand-red/20 space-y-1">
                      <span className="text-[9px] uppercase font-bold text-brand-red tracking-widest brightness-110">Structure</span>
                      <p className="text-[10px] text-white/90 leading-tight">{trade.structureAnalysis}</p>
                    </div>

                    <div className="p-3 bg-white/10 rounded-xl border border-white/20 space-y-1">
                      <span className="text-[9px] uppercase font-bold text-white tracking-widest opacity-90">Key Zones</span>
                      <p className="text-[10px] text-neutral-200 font-mono leading-tight">{trade.keyZonesAnalysis}</p>
                    </div>
                  </div>

                  <p className="text-[10px] text-neutral-300 leading-relaxed italic line-clamp-2">{trade.tradeExplanation}</p>
                </div>
              ))}
              {tradeHistory.length === 0 && (
                <div className="col-span-full py-40 text-center opacity-20 border-2 border-dashed border-white/10 rounded-3xl">
                  <p className="font-mono uppercase tracking-[0.5em]">No intel archived</p>
                </div>
              )}
            </div>
          </div>
        );
      case "metatrader":
        return <MetaTraderLink />;
      case "execution":
        return <AutoExecutionEngine />;
      default:
        return (
          <div className="flex flex-col items-center justify-center py-40 opacity-20">
            <h2 className="text-6xl font-display font-black tracking-tighter italic">TERMINAL OFFLINE</h2>
            <p className="font-mono uppercase tracking-[0.5em] text-sm mt-4">Module not engaged</p>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen relative font-sans overflow-x-hidden trading-grid">
      <ThunderstormBackground 
        intensity={stormIntensity} 
        enabled={bgEnabled} 
        themeColor={themeColor} 
        overlayOpacity={overlayOpacity}
      />
      
      <Sidebar 
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeView={activeView} 
        onNavigate={(v) => setActiveView(v as View)}
        onThemeChange={setThemeColor}
        themeColor={themeColor}
      />

      <main className="min-h-screen flex flex-col">
        <header className="sticky top-0 z-40 w-full px-6 py-6 flex justify-between items-center transition-all bg-black border-b border-brand-red/30 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
          <div className="absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-brand-red to-transparent opacity-60 shadow-[0_0_15px_rgba(255,0,0,0.6)]" />
          
          <div className="flex items-center">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="p-3 bg-white/5 rounded-2xl hover:bg-brand-red/20 transition-all border border-white/10 hover:border-brand-red/40 group shadow-lg"
            >
              <Menu className="h-6 w-6 text-white group-hover:scale-110 group-hover:text-brand-red transition-all" />
            </button>
          </div>

          <div className="flex-1 flex justify-center relative mt-1">
              <button 
                onClick={toggleFullscreen}
                className="relative px-10 py-3 bg-white/[0.04] backdrop-blur-md rounded-full border border-white/10 flex items-center group transition-all hover:bg-white/[0.08] hover:border-brand-red/30 active:scale-95 cursor-pointer outline-none"
              >
                {/* Logo Ambient Light */}
                <div className="absolute inset-0 bg-brand-red/15 blur-[35px] rounded-full opacity-50 group-hover:opacity-80 transition-opacity" />
                
                <motion.h1 
                  initial={{ y: -10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="text-lg md:text-2xl font-display font-black tracking-[0.6em] text-white flex items-center relative z-10"
                >
                  <span className="text-[#ffffff] drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]">FX</span> 
                  <span className="text-brand-red ml-4 brightness-[3] drop-shadow-[0_0_25px_rgba(255,0,0,1)] neon-text-red">SIGNALS</span>
                  
                  {/* Neon Accent Dot */}
                  <div className="ml-4 flex items-center">
                    <div className="w-1.5 h-1.5 bg-brand-red rounded-full shadow-[0_0_15px_#ff0000] animate-pulse" />
                  </div>
                </motion.h1>
              </button>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            {authStatus === "secure" ? (
              <div className="bg-green-500/10 border border-green-500/30 px-3 py-1.5 rounded-full flex items-center gap-2 shadow-[0_0_10px_rgba(34,197,94,0.2)]">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full shadow-[0_0_8px_#22c55e]" />
                <span className="hidden md:inline text-[9px] font-mono text-green-400 uppercase font-black tracking-widest">Cloud Active</span>
              </div>
            ) : (
              <div className="bg-brand-red/10 border border-brand-red/40 px-3 py-1.5 rounded-full flex items-center gap-2 shadow-[0_0_10px_rgba(255,0,0,0.2)]">
                <div className="w-1.5 h-1.5 bg-brand-red rounded-full animate-pulse shadow-[0_0_8px_#ff0000]" />
                <span className="hidden md:inline text-[9px] font-mono text-brand-red uppercase font-black tracking-widest brightness-125">Local</span>
              </div>
            )}
            
            <BrandedAvatar size="sm" />

            <button 
              onClick={toggleFullscreen}
              className="p-3.5 bg-white/5 rounded-2xl hover:bg-white/15 active:scale-90 transition-all border border-white/10 group cursor-pointer flex items-center justify-center shadow-lg"
              title="Toggle Fullscreen"
            >
              {isFullscreen ? (
                <Minimize className="h-5 w-5 text-white/70 group-hover:text-brand-red group-hover:scale-110 transition-all" />
              ) : (
                <Maximize className="h-5 w-5 text-white/70 group-hover:text-brand-red group-hover:scale-110 transition-all" />
              )}
            </button>
          </div>
        </header>

        <div className="flex-1 container mx-auto px-4 py-8 relative max-w-3xl lg:max-w-6xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <AICoach />
      
      {/* Full screen ambient red vignette */}
      <div className="fixed inset-0 pointer-events-none shadow-[inset_0_0_150px_rgba(255,0,0,0.1)] z-0" />
    </div>
  );
};
