import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Zap, Shield, HelpCircle, AlertTriangle, Trash2, Power, RefreshCw, 
  Activity, DollarSign, Sliders, TrendingUp, TrendingDown, Clock, HelpCircle as HelpIcon, Lock, Globe 
} from "lucide-react";
import { cn } from "../lib/utils";
import { 
  Position, ClosedTradeLog, EngineSettings, DEFAULT_SETTINGS,
  getSavedSettings, saveSettings, getActivePositions, saveActivePositions,
  getClosedTradeLogs, getDailyTradeCount, checkRevengeCooldown,
  liquidatePosition, invokeEmergencyStop, tickAndSyncPositions
} from "../utils/autoExecutionBridge";

export const AutoExecutionEngine: React.FC = () => {
  const [settings, setSettings] = useState<EngineSettings>(DEFAULT_SETTINGS);
  const [positions, setPositions] = useState<Position[]>([]);
  const [closedLogs, setClosedLogs] = useState<ClosedTradeLog[]>([]);
  const [dailyTradesCount, setDailyTradesCount] = useState(0);
  const [cooldownStatus, setCooldownStatus] = useState({ isBlocked: false, remainingMs: 0 });
  const [activeTab, setActiveTab] = useState<"control" | "positions" | "logs">("control");
  const [mtLinked, setMtLinked] = useState(false);

  // Sync state initially and on custom storage events
  const loadState = () => {
    setSettings(getSavedSettings());
    setPositions(getActivePositions());
    setClosedLogs(getClosedTradeLogs());
    setDailyTradesCount(getDailyTradeCount());
    setCooldownStatus(checkRevengeCooldown());
    setMtLinked(!!localStorage.getItem("mt_session"));
  };

  useEffect(() => {
    loadState();

    // Listen to positions and settings changes
    const handleSettingsUpdate = () => setSettings(getSavedSettings());
    const handlePositionsUpdate = () => {
      setPositions(getActivePositions());
      setDailyTradesCount(getDailyTradeCount());
    };
    const handleLogsUpdate = () => {
      setClosedLogs(getClosedTradeLogs());
      setCooldownStatus(checkRevengeCooldown());
      setDailyTradesCount(getDailyTradeCount());
    };

    window.addEventListener("mt_settings_updated", handleSettingsUpdate);
    window.addEventListener("mt_positions_updated", handlePositionsUpdate);
    window.addEventListener("mt_closed_logs_updated", handleLogsUpdate);
    window.addEventListener("storage", loadState);

    return () => {
      window.removeEventListener("mt_settings_updated", handleSettingsUpdate);
      window.removeEventListener("mt_positions_updated", handlePositionsUpdate);
      window.removeEventListener("mt_closed_logs_updated", handleLogsUpdate);
      window.removeEventListener("storage", loadState);
    };
  }, []);

  // Cooldown timer tick loop
  useEffect(() => {
    const cooldownInterval = setInterval(() => {
      setCooldownStatus(checkRevengeCooldown());
    }, 1000);
    return () => clearInterval(cooldownInterval);
  }, []);

  // Live Position price ticking loop
  useEffect(() => {
    const positionInterval = setInterval(() => {
      if (positions.length > 0 && !settings.emergencyStopActive) {
        tickAndSyncPositions();
      }
    }, 3000); // Ticks every 3 seconds for dynamic active engagement
    return () => clearInterval(positionInterval);
  }, [positions, settings.emergencyStopActive]);

  const handleToggleEngine = () => {
    if (settings.emergencyStopActive) {
      alert("Please release the Emergency Stop parameter first before enabling the core engine");
      return;
    }
    const updated = { ...settings, isEnabled: !settings.isEnabled };
    setSettings(updated);
    saveSettings(updated);
  };

  const handleModeChange = (mode: "manual" | "auto" | "semi-auto") => {
    const updated = { ...settings, mode };
    setSettings(updated);
    saveSettings(updated);
  };

  const handleRangeSettingsChange = (key: keyof EngineSettings, val: number | boolean) => {
    const updated = { ...settings, [key]: val } as EngineSettings;
    setSettings(updated);
    saveSettings(updated);
  };

  const handleManualLiquidate = (id: string) => {
    liquidatePosition(id, "LIQUIDATED");
    loadState();
  };

  const handleEmergencyStopClick = () => {
    if (window.confirm("WARNING: Emergency Stop will immediately close and liquidate all MetaTrader open positions, halt active AI order triggers, and freeze auto-execution. Proceed?")) {
      invokeEmergencyStop();
      loadState();
    }
  };

  const handleResetEmergencyStop = () => {
    const updated = { ...settings, emergencyStopActive: false };
    setSettings(updated);
    saveSettings(updated);
    alert("Emergency Stop disengaged. You may now activate the Neural core router.");
  };

  // Performance Statistics (Closed trades logs)
  const totalClosedCount = closedLogs.length;
  const profitableTrades = closedLogs.filter(t => t.profit > 0);
  const totalProfitSum = closedLogs.reduce((sum, t) => sum + t.profit, 0);
  const winRate = totalClosedCount > 0 ? Math.round((profitableTrades.length / totalClosedCount) * 100) : 0;

  // Format cooldown timer string
  const formatCooldown = (ms: number) => {
    if (ms <= 0) return "Active/None";
    const totalSecs = Math.floor(ms / 1000);
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="space-y-8">
      {/* Title & Core Controls */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-brand-red/20">
        <div>
          <h2 className="text-3xl font-display font-black tracking-tighter uppercase italic text-white flex items-center gap-3">
            <Zap className="h-8 w-8 text-brand-red shadow-neon-brand brightness-125" />
            Execution Engine
          </h2>
          <p className="text-[10px] font-mono text-neutral-400 mt-1 uppercase tracking-widest leading-loose">
            Algorand Quant AI Neural Terminal • Live bridge: {mtLinked ? "CONNECTED" : "NOT LINKED"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          {/* Emergency Stop Button */}
          {settings.emergencyStopActive ? (
            <button
              onClick={handleResetEmergencyStop}
              className="px-6 py-3 bg-green-500/10 hover:bg-green-500/20 text-green-400 border border-green-500/40 rounded-2xl text-[10px] font-display font-black uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(34,197,94,0.1)] active:scale-95 cursor-pointer"
            >
              DISENGAGE EM-STOP
            </button>
          ) : (
            <button
              onClick={handleEmergencyStopClick}
              disabled={positions.length === 0 && !settings.isEnabled}
              className="px-6 py-3 bg-brand-red/20 hover:bg-brand-red text-brand-red hover:text-white border border-brand-red/40 hover:border-brand-red rounded-2xl text-[10px] font-display font-black uppercase tracking-widest transition-all shadow-neon-brand active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              EMERGENCY STOP (LIQUIDATE)
            </button>
          )}

          {/* Core Enable Switch */}
          <button
            onClick={handleToggleEngine}
            disabled={!mtLinked || settings.emergencyStopActive}
            className={cn(
              "px-6 py-3 rounded-2xl text-[10px] font-display font-black uppercase tracking-widest transition-all border flex items-center gap-2.5",
              !mtLinked ? "bg-black border-white/5 text-white/20 cursor-not-allowed" :
              settings.isEnabled 
                ? "bg-green-500 text-white border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.4)] hover:brightness-110 cursor-pointer" 
                : "bg-black hover:bg-white/5 border-white/10 hover:border-white/20 text-white/50 hover:text-white cursor-pointer"
            )}
          >
            <Power className="h-3.5 w-3.5" />
            {settings.isEnabled ? "SYSTEM ENGAGED" : "SYSTEM OFFLINE"}
          </button>
        </div>
      </div>

      {!mtLinked && (
        <div className="bg-brand-red/10 border-2 border-brand-red/30 rounded-3xl p-6 flex flex-col md:flex-row items-start md:items-center gap-4 shadow-lg animate-pulse">
          <AlertTriangle className="h-10 w-10 text-brand-red shrink-0" />
          <div className="flex-1 space-y-1">
            <h4 className="text-sm font-display font-black uppercase tracking-wider text-white">METATRADER LIVE NOT CONNECTED</h4>
            <p className="text-xs text-neutral-400 font-mono">
              The Auto-Execution Core is strictly bricked until a valid MT4/MT5 Account session is connected. Go to the "Metatrader" tab in Sidebar first to sync credentials.
            </p>
          </div>
        </div>
      )}

      {/* Stats Bento Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* balance / risk metrics */}
        <div className="bg-black/40 border border-white/10 rounded-[2rem] p-6 space-y-4">
          <div className="flex justify-between items-center text-[10px] font-mono text-white/40 font-black uppercase tracking-widest border-b border-white/5 pb-3">
            <span>Terminal Capital Config</span>
            <DollarSign className="h-4 w-4 text-brand-red" />
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-[9px] font-mono text-white/40 uppercase tracking-widest ml-1 block mb-1.5">Broker Balance ($)</label>
              <input 
                type="number"
                value={settings.accountBalance}
                onChange={(e) => handleRangeSettingsChange("accountBalance", Math.max(100, parseFloat(e.target.value) || 0))}
                className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-xs font-mono text-white focus:outline-none focus:border-brand-red/40 transition-all shadow-inner"
              />
            </div>
            <div className="flex justify-between items-center text-[11px] font-mono text-white/80 bg-white/[0.02] p-3 rounded-xl border border-white/5">
              <span>Lot multiplier (EURUSD, SL 20p):</span>
              <span className="text-brand-red font-black">
                {((settings.accountBalance * (settings.riskPercent / 100)) / 200).toFixed(2)} Lots
              </span>
            </div>
          </div>
        </div>

        {/* Winrate/performance summary */}
        <div className="bg-black/40 border border-white/10 rounded-[2rem] p-6 space-y-4">
          <div className="flex justify-between items-center text-[10px] font-mono text-white/40 font-black uppercase tracking-widest border-b border-white/5 pb-3">
            <span>Performance Records</span>
            <Activity className="h-4 w-4 text-green-400" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl text-center">
              <span className="block text-[8px] font-mono text-white/30 uppercase tracking-widest mb-1">Win Rate %</span>
              <span className="text-xl font-display font-black text-green-400">{winRate}%</span>
            </div>
            <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl text-center">
              <span className="block text-[8px] font-mono text-white/30 uppercase tracking-widest mb-1">Net Closed P&L</span>
              <span className={cn(
                "text-xl font-display font-black",
                totalProfitSum >= 0 ? "text-green-400" : "text-brand-red"
              )}>
                {totalProfitSum >= 0 ? "+" : ""}${totalProfitSum.toFixed(2)}
              </span>
            </div>
          </div>
          <p className="text-[10px] text-center text-white/40 font-mono uppercase tracking-[0.15em]">
            Total Closed Position count: <span className="font-black text-white">{totalClosedCount}</span>
          </p>
        </div>

        {/* safety checks details */}
        <div className="bg-black/40 border border-white/10 rounded-[2rem] p-6 space-y-4">
          <div className="flex justify-between items-center text-[10px] font-mono text-white/40 font-black uppercase tracking-widest border-b border-white/5 pb-3">
            <span>Safety Shield Checks</span>
            <Shield className="h-4 w-4 text-brand-red" />
          </div>
          <div className="space-y-3.5 font-mono text-xs">
            <div className="flex justify-between items-center pb-2.5 border-b border-white/5">
              <span className="text-white/40 uppercase tracking-widest text-[9px]">Daily Signal Count</span>
              <span className={cn(
                "font-black text-[11px] px-2.5 py-0.5 rounded-md",
                dailyTradesCount >= settings.maxDailyTrades ? "bg-brand-red/10 text-brand-red border border-brand-red/20" : "bg-white/5 text-white/90"
              )}>
                {dailyTradesCount}/{settings.maxDailyTrades} Limit
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-white/40 uppercase tracking-widest text-[9px]">Revenge Block Cooldown</span>
              {cooldownStatus.isBlocked ? (
                <span className="text-brand-red bg-brand-red/10 px-2 py-0.5 rounded-md border border-brand-red/20 font-black text-[10px] flex items-center gap-1.5 animate-pulse">
                  <Clock size={12} />
                  {formatCooldown(cooldownStatus.remainingMs)}
                </span>
              ) : (
                <span className="text-green-400 bg-green-500/10 px-2.5 py-0.5 rounded-md border border-green-500/20 text-[10px] font-black uppercase">
                  READY (Armed)
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-white/10">
        <button
          onClick={() => setActiveTab("control")}
          className={cn(
            "px-6 py-4 text-xs font-display font-black uppercase tracking-[0.25em] transition-all relative border-b-2",
            activeTab === "control" 
              ? "text-brand-red border-brand-red brightness-125" 
              : "text-white/40 border-transparent hover:text-white"
          )}
        >
          Engine Parameters
        </button>
        <button
          onClick={() => setActiveTab("positions")}
          className={cn(
            "px-6 py-4 text-xs font-display font-black uppercase tracking-[0.25em] transition-all relative border-b-2 flex items-center gap-2",
            activeTab === "positions" 
              ? "text-brand-red border-brand-red brightness-125" 
              : "text-white/40 border-transparent hover:text-white"
          )}
        >
          Open Positions
          {positions.length > 0 && (
            <span className="bg-brand-red text-white text-[9px] font-semibold px-2 py-0.5 rounded-full shadow-neon-brand animate-pulse">
              {positions.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("logs")}
          className={cn(
            "px-6 py-4 text-xs font-display font-black uppercase tracking-[0.25em] transition-all relative border-b-2",
            activeTab === "logs" 
              ? "text-brand-red border-brand-red brightness-125" 
              : "text-white/40 border-transparent hover:text-white"
          )}
        >
          Closed Signal Log
        </button>
      </div>

      <AnimatePresence mode="wait">
        {/* TAB 1: PARAMETERS */}
        {activeTab === "control" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-8"
          >
            {/* Parameters Settings grid */}
            <div className="bg-black/50 border border-white/10 rounded-[2.5rem] p-8 space-y-8">
              <div className="flex items-center gap-3 border-b border-white/5 pb-5">
                <Sliders className="h-5 w-5 text-brand-red brightness-110" />
                <h3 className="text-sm font-display font-black uppercase tracking-[0.2em] text-white">Engine Allocation Parameters</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Mode Select */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] font-mono text-white/50 font-black uppercase tracking-widest ml-1">Execution Mode Mode</label>
                    <HelpIcon size={12} className="text-white/20 hover:text-brand-red cursor-help" title="Select between instant automated layout triggers, semi-automated checking confidence rules, or lock for complete manual confirmations" />
                  </div>
                  <div className="grid grid-cols-3 bg-black/60 p-1.5 rounded-2xl border border-white/10">
                    {(["manual", "semi-auto", "auto"] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => handleModeChange(m)}
                        className={cn(
                          "py-3 rounded-xl text-[9px] font-display font-black uppercase tracking-widest transition-all",
                          settings.mode === m 
                            ? "bg-brand-red text-white shadow-neon-brand" 
                            : "text-white/30 hover:text-white/70"
                        )}
                      >
                        {m === "auto" ? "FULLY AUTO" : m === "semi-auto" ? "SEMI-AUTO" : "MANUAL CLAMP"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Risk allocation slider */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-[10px] font-mono text-white/50 font-black uppercase tracking-widest px-1">
                    <span>Capital Risk Limit per Order</span>
                    <span className="text-brand-red brightness-125 font-black">{settings.riskPercent}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.25"
                    max="5"
                    step="0.25"
                    value={settings.riskPercent}
                    onChange={(e) => handleRangeSettingsChange("riskPercent", parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-brand-red"
                  />
                  <div className="flex justify-between text-[8px] font-mono text-white/30 uppercase">
                    <span>Conservative (0.25%)</span>
                    <span>Aggressive (5.0%)</span>
                  </div>
                </div>

                {/* Min Confidence (Visible in Semi-Auto mode) */}
                <div className={cn("space-y-3 transition-opacity", settings.mode !== "semi-auto" && "opacity-30 pointer-events-none")}>
                  <div className="flex justify-between items-center text-[10px] font-mono text-white/50 font-black uppercase tracking-widest px-1">
                    <span>Minimum Signal Confidence</span>
                    <span className="text-white brightness-125 font-black">{settings.minConfidence}%</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="95"
                    step="5"
                    value={settings.minConfidence}
                    onChange={(e) => handleRangeSettingsChange("minConfidence", parseInt(e.target.value))}
                    className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-brand-red"
                  />
                  <div className="flex justify-between text-[8px] font-mono text-white/30 uppercase">
                    <span>Unfiltered (50%)</span>
                    <span>High Pro (95%)</span>
                  </div>
                </div>

                {/* Drawdown Max Daily Loss */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-[10px] font-mono text-white/50 font-black uppercase tracking-widest px-1">
                    <span>Max Daily Loss Limit (Drawdown Shield)</span>
                    <span className="text-brand-red brightness-125 font-black">{settings.maxDailyLossPercent}%</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="0.5"
                    value={settings.maxDailyLossPercent}
                    onChange={(e) => handleRangeSettingsChange("maxDailyLossPercent", parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-brand-red"
                  />
                  <div className="flex justify-between text-[8px] font-mono text-white/30 uppercase">
                    <span>1.0% Capital Max</span>
                    <span>10.0% Capital Max</span>
                  </div>
                </div>

                {/* Daily open trades limits input */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] font-mono text-white/40 uppercase tracking-widest ml-1 block mb-1.5">Max Simultaneously Open</label>
                    <input 
                      type="number"
                      min="1"
                      max="10"
                      value={settings.maxOpenTrades}
                      onChange={(e) => handleRangeSettingsChange("maxOpenTrades", Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-xs font-mono text-white focus:outline-none focus:border-brand-red/40 transition-all shadow-inner"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-mono text-white/40 uppercase tracking-widest ml-1 block mb-1.5">Max Signals Daily Limit</label>
                    <input 
                      type="number"
                      min="1"
                      max="20"
                      value={settings.maxDailyTrades}
                      onChange={(e) => handleRangeSettingsChange("maxDailyTrades", Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-xs font-mono text-white focus:outline-none focus:border-brand-red/40 transition-all shadow-inner"
                    />
                  </div>
                </div>

                {/* Trailing Stop & Break Even */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] font-mono text-white/40 uppercase tracking-widest ml-1 block mb-1.5">Trailing Stop (Pips)</label>
                    <input 
                      type="number"
                      min="0"
                      max="100"
                      value={settings.trailingStopPips}
                      onChange={(e) => handleRangeSettingsChange("trailingStopPips", Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-xs font-mono text-white focus:outline-none focus:border-brand-red/40 transition-all shadow-inner"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-mono text-white/40 uppercase tracking-widest ml-1 block mb-1.5">Break-Even Ratio (Risk RR)</label>
                    <input 
                      type="number"
                      min="0"
                      max="3"
                      step="0.1"
                      value={settings.breakEvenRatio}
                      onChange={(e) => handleRangeSettingsChange("breakEvenRatio", Math.max(0, parseFloat(e.target.value) || 0))}
                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-xs font-mono text-white focus:outline-none focus:border-brand-red/40 transition-all shadow-inner"
                    />
                  </div>
                </div>

                {/* News protection switch */}
                <div className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-2xl">
                  <span className="font-mono text-xs uppercase tracking-widest text-white/60">Flash News Protection Filter</span>
                  <button
                    onClick={() => handleRangeSettingsChange("newsProtection", !settings.newsProtection)}
                    className={cn(
                      "px-4 py-2 rounded-xl text-[9px] font-display font-black uppercase transition-all tracking-widest border",
                      settings.newsProtection 
                        ? "bg-brand-red/10 border-brand-red/30 text-brand-red shadow-neon-brand"
                        : "bg-black border-white/10 text-white/30"
                    )}
                  >
                    {settings.newsProtection ? "SECURE BYPASS" : "BYPASS OFF"}
                  </button>
                </div>

                {/* revenge cooldown delays parameters logic */}
                <div className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-2xl">
                  <div className="space-y-0.5 text-left">
                    <span className="font-mono text-xs uppercase tracking-widest text-white/60 block">Revenge Cooldown Block</span>
                    <span className="text-[8px] font-mono text-neutral-500 uppercase block">Lock trading for {settings.cooldownHours}h after loss</span>
                  </div>
                  <button
                    onClick={() => handleRangeSettingsChange("blockOnLossCooldown", !settings.blockOnLossCooldown)}
                    className={cn(
                      "px-4 py-2 rounded-xl text-[9px] font-display font-black uppercase transition-all tracking-widest border",
                      settings.blockOnLossCooldown 
                        ? "bg-brand-red/10 border-brand-red/30 text-brand-red shadow-neon-brand"
                        : "bg-black border-white/10 text-white/30"
                    )}
                  >
                    {settings.blockOnLossCooldown ? "ARMED LOCK" : "MUTED"}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 2: ACTIVE OPEN POSITIONS */}
        {activeTab === "positions" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {positions.length === 0 ? (
              <div className="text-center py-20 border-2 border-dashed border-white/10 rounded-[2.5rem] bg-black/30">
                <Globe className="h-12 w-12 mx-auto mb-4 text-white/15 animate-pulse" />
                <h4 className="text-xs font-mono uppercase tracking-[0.3em] text-white/40">No Signals Currently Running Active</h4>
                <p className="text-[10px] text-neutral-500 font-mono mt-1 uppercase">Run analysis in scanner to trigger order entries</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {positions.map((pos) => {
                  const isJpy = pos.symbol.toUpperCase().includes("JPY");
                  return (
                    <motion.div
                      key={pos.id}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-black/50 border-2 border-white/10 hover:border-brand-red/30 transition-all rounded-[2rem] p-6 space-y-5 relative overflow-hidden"
                    >
                      {/* Ambient light layer in cards depending on active buy/sell */}
                      <div className={cn(
                        "absolute top-0 right-0 w-80 h-32 blur-[90px] rounded-full pointer-events-none opacity-20",
                        pos.type === "BUY" ? "bg-green-500" : "bg-brand-red"
                      )} />

                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-white/5 pb-4 gap-4 relative z-10">
                        <div className="flex items-center gap-3">
                          <span className="text-lg font-display font-black tracking-tight text-white">{pos.symbol}</span>
                          <span className={cn(
                            "px-3 py-1 text-[9px] font-display font-black rounded uppercase tracking-wider",
                            pos.type === "BUY" ? "bg-green-500/15 text-green-400 border border-green-500/20" : "bg-brand-red/15 text-brand-red border border-brand-red/20"
                          )}>
                            {pos.type}
                          </span>
                          <span className="text-[10px] font-mono text-white/50 bg-white/5 px-2 py-0.5 rounded border border-white/10 font-bold">{pos.lotSize} Lots</span>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <span className="block text-[8px] font-mono text-white/30 uppercase tracking-widest mb-0.5">Time Filed</span>
                            <span className="text-[10px] font-mono text-white/60">{new Date(pos.timestamp).toLocaleTimeString()}</span>
                          </div>
                          
                          <div className={cn(
                            "text-xl font-mono font-black border-l border-white/10 pl-4 min-w-[100px] text-right drop-shadow-[0_0_8px_rgba(255,255,255,0.1)]",
                            pos.profit >= 0 ? "text-green-400" : "text-brand-red"
                          )}>
                            {pos.profit >= 0 ? "+" : ""}${pos.profit.toFixed(2)}
                          </div>
                        </div>
                      </div>

                      {/* Execution Details pricing breakdown */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 relative z-10">
                        <div className="bg-white/[0.02] border border-white/5 rounded-xl px-4 py-3">
                          <span className="block text-[8px] font-mono text-white/40 uppercase tracking-widest mb-1">Open Price</span>
                          <span className="text-xs font-mono font-black text-white">{pos.entryPrice.toFixed(isJpy ? 3 : 5)}</span>
                        </div>
                        <div className="bg-white/[0.02] border border-white/5 rounded-xl px-4 py-3">
                          <span className="block text-[8px] font-mono text-white/40 uppercase tracking-widest mb-1">Current Tick</span>
                          <span className="text-xs font-mono font-black text-white">{pos.currentPrice.toFixed(isJpy ? 3 : 5)}</span>
                        </div>
                        <div className="bg-white/[0.02] border border-white/5 rounded-xl px-4 py-3 border-brand-red/20">
                          <span className="block text-[8px] font-mono text-brand-red/60 uppercase tracking-widest mb-1 font-black">Dynamic SL</span>
                          <span className="text-xs font-mono font-black text-brand-red">{pos.stopLoss.toFixed(isJpy ? 3 : 5)}</span>
                        </div>
                        <div className="bg-white/[0.02] border border-white/5 rounded-xl px-4 py-3 border-green-500/20">
                          <span className="block text-[8px] font-mono text-green-400/60 uppercase tracking-widest mb-1 font-black">Take Profit Target</span>
                          <span className="text-xs font-mono font-black text-green-400">{pos.takeProfit.toFixed(isJpy ? 3 : 5)}</span>
                        </div>
                      </div>

                      {/* Position bottom actions reasons */}
                      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 pt-4 border-t border-white/5 relative z-10">
                        <div className="flex-1">
                          <span className="block text-[8px] font-mono text-white/40 uppercase tracking-widest mb-1">AI Scan Directive reason</span>
                          <p className="text-[10px] text-white/70 italic line-clamp-1 leading-relaxed">{pos.reasoning}</p>
                        </div>

                        <button
                          onClick={() => handleManualLiquidate(pos.id)}
                          className="px-5 py-3.5 bg-brand-red/10 border border-brand-red/30 hover:bg-brand-red/20 hover:border-brand-red/60 text-brand-red text-[10px] font-display font-black uppercase tracking-widest rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-125"
                        >
                          <Trash2 size={13} /> Close Position
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 3: TRADES LOG */}
        {activeTab === "logs" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {closedLogs.length === 0 ? (
              <div className="text-center py-20 border-2 border-dashed border-white/10 rounded-[2.5rem] bg-black/30">
                <Clock className="h-12 w-12 mx-auto mb-4 text-white/15" />
                <h4 className="text-xs font-mono uppercase tracking-[0.3em] text-white/40">Intel Archive Empty</h4>
                <p className="text-[10px] text-neutral-500 font-mono mt-1 uppercase">No trade executions logged dynamically yet</p>
              </div>
            ) : (
              <div className="bg-black/40 border border-white/10 rounded-[2.5rem] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs font-mono">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/[0.02] text-white/50 uppercase text-[9px] tracking-widest">
                        <th className="p-5 font-black">Trade pair</th>
                        <th className="p-5 font-black-none">Direction</th>
                        <th className="p-5 font-black">Lots</th>
                        <th className="p-5 font-black">Target entry/close</th>
                        <th className="p-5 font-black">Outcome status</th>
                        <th className="p-5 font-black text-right">Profit metric</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {closedLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-white/[0.01] transition-all">
                          <td className="p-5">
                            <span className="block font-bold text-white text-[13px]">{log.symbol}</span>
                            <span className="block text-[8px] text-neutral-500 mt-1 uppercase">
                              {new Date(log.timestamp).toLocaleDateString()} {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </td>
                          <td className="p-5">
                            <span className={cn(
                              "px-2 py-0.5 rounded text-[9px] font-extrabold uppercase",
                              log.type === "BUY" ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-brand-red/10 text-brand-red border border-brand-red/20"
                            )}>{log.type}</span>
                          </td>
                          <td className="p-5 text-white/80 font-bold">{log.lotSize}</td>
                          <td className="p-5">
                            <div className="text-white/80">In: <span className="text-white font-bold">{log.entryPrice}</span></div>
                            <div className="text-white/40 mt-1">Out: <span className="text-white/80 font-bold">{log.closePrice}</span></div>
                          </td>
                          <td className="p-5">
                            <span className={cn(
                              "px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider",
                              log.status === "TP" ? "bg-green-500 text-white" :
                              log.status === "SL" ? "bg-brand-red text-white" : "bg-white/10 text-white/60"
                            )}>
                              {log.status === "TP" ? "TP TAKE" : log.status === "SL" ? "SL PROTECT" : log.status}
                            </span>
                          </td>
                          <td className={cn(
                            "p-5 text-right font-black text-sm",
                            log.profit >= 0 ? "text-green-400" : "text-brand-red"
                          )}>
                            {log.profit >= 0 ? "+" : ""}${log.profit.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
export default AutoExecutionEngine;
