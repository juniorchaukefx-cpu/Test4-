export interface Position {
  id: string;
  symbol: string;
  type: "BUY" | "SELL";
  entryPrice: number;
  currentPrice: number;
  stopLoss: number;
  takeProfit: number;
  lotSize: number;
  riskPercent: number;
  confidenceScore: number;
  timestamp: string;
  profit: number;
  reasoning: string;
  pipsProfit: number;
  hasMovedToBreakEven?: boolean;
}

export interface ClosedTradeLog {
  id: string;
  symbol: string;
  type: "BUY" | "SELL";
  entryPrice: number;
  closePrice: number;
  stopLoss: number;
  takeProfit: number;
  lotSize: number;
  profit: number;
  timestamp: string; // close time
  executionTime: string; // entry time
  reasoning: string;
  status: "TP" | "SL" | "LIQUIDATED" | "DYNAMIC_CLOSE";
}

export interface EngineSettings {
  isEnabled: boolean; // Auto trade state
  mode: "manual" | "auto" | "semi-auto";
  minConfidence: number; // e.g. 80%
  riskPercent: number; // e.g. 1%
  accountBalance: number; // e.g. 10000
  maxDailyLossPercent: number; // e.g. 5%
  maxOpenTrades: number; // e.g. 3
  maxDailyTrades: number; // e.g. 5
  trailingStopPips: number; // e.g. 15 (0 for disabled)
  breakEvenRatio: number; // e.g. 1.0 (once in 1:1 profit, move SL to entry)
  newsProtection: boolean;
  blockOnLossCooldown: boolean; // Revenge trading guard
  cooldownHours: number; // e.g. 2 hours after a loss
  emergencyStopActive: boolean;
}

export const DEFAULT_SETTINGS: EngineSettings = {
  isEnabled: false,
  mode: "semi-auto",
  minConfidence: 80,
  riskPercent: 1.0,
  accountBalance: 10000,
  maxDailyLossPercent: 3.0,
  maxOpenTrades: 3,
  maxDailyTrades: 5,
  trailingStopPips: 15,
  breakEvenRatio: 1.0,
  newsProtection: true,
  blockOnLossCooldown: true,
  cooldownHours: 2,
  emergencyStopActive: false,
};

// Utilities to read and write state to localStorage safely
export function getSavedSettings(): EngineSettings {
  try {
    const saved = localStorage.getItem("mt_engine_settings");
    if (saved) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    }
  } catch (e) {
    console.error("Error reading engine settings:", e);
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: EngineSettings) {
  localStorage.setItem("mt_engine_settings", JSON.stringify(settings));
  window.dispatchEvent(new Event("mt_settings_updated"));
}

export function getActivePositions(): Position[] {
  try {
    const saved = localStorage.getItem("mt_active_positions");
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export function saveActivePositions(positions: Position[]) {
  localStorage.setItem("mt_active_positions", JSON.stringify(positions));
  window.dispatchEvent(new Event("mt_positions_updated"));
}

export function getClosedTradeLogs(): ClosedTradeLog[] {
  try {
    const saved = localStorage.getItem("mt_closed_logs");
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export function saveClosedTradeLogs(logs: ClosedTradeLog[]) {
  localStorage.setItem("mt_closed_logs", JSON.stringify(logs));
  window.dispatchEvent(new Event("mt_closed_logs_updated"));
}

export function getDailyTradeCount(): number {
  try {
    const logs = getClosedTradeLogs();
    const positions = getActivePositions();
    const today = new Date().toDateString();
    
    const closedCount = logs.filter(l => new Date(l.timestamp).toDateString() === today).length;
    const activeCount = positions.filter(p => new Date(p.timestamp).toDateString() === today).length;
    return closedCount + activeCount;
  } catch {
    return 0;
  }
}

// Check if currently held on revenge trading cooldown (due to a previous loss)
export function checkRevengeCooldown(): { isBlocked: boolean; remainingMs: number } {
  const settings = getSavedSettings();
  if (!settings.blockOnLossCooldown) return { isBlocked: false, remainingMs: 0 };
  
  const logs = getClosedTradeLogs();
  const lastLoss = logs
    .filter(log => log.profit < 0)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
    
  if (!lastLoss) return { isBlocked: false, remainingMs: 0 };
  
  const cooldownDuration = settings.cooldownHours * 60 * 60 * 1000;
  const elapsed = Date.now() - new Date(lastLoss.timestamp).getTime();
  
  if (elapsed < cooldownDuration) {
    return { isBlocked: true, remainingMs: cooldownDuration - elapsed };
  }
  
  return { isBlocked: false, remainingMs: 0 };
}

// Calculate appropriate lot size
export function calculateLotSize(symbol: string, entry: number, sl: number, settings: EngineSettings): number {
  if (entry === sl || sl === 0) return 0.1; // Default fallback lot
  
  const balance = settings.accountBalance;
  const riskAmount = balance * (settings.riskPercent / 100);
  
  const isJpy = symbol.toUpperCase().includes("JPY");
  // Calculate stop loss in pips
  // Standard pair: 1 pip = 0.0001. JPY pair: 1 pip = 0.01.
  const pipRatio = isJpy ? 0.01 : 0.0001;
  const slPips = Math.abs(entry - sl) / pipRatio;
  
  if (slPips <= 0) return 0.1;
  
  // Handled using Forex pip value constants ($10 per full lot for currency majors/crosses)
  const lotSize = riskAmount / (slPips * 10);
  // Restrict to standard MT minimum step and precision
  return Math.max(0.01, Math.min(100, Math.round(lotSize * 100) / 100));
}

// Validate rules and proceed with trade execution
export function validateAndExecuteTrade(
  trade: {
    symbol: string;
    decision: "BUY" | "SELL" | "WAIT";
    entryZone: string;
    stopLoss: number;
    takeProfit: number;
    confidenceScore: number;
    tradeExplanation: string;
  },
  forceManualConfirm: boolean = false
): { executed: boolean; reason: string; position?: Position } {
  const settings = getSavedSettings();
  
  // Emergency stop protection
  if (settings.emergencyStopActive) {
    return { executed: false, reason: "BLOCKED: EMERGENCY STOP ACTIVE" };
  }

  // Check check meta session link
  const mtSession = localStorage.getItem("mt_session");
  if (!mtSession) {
    return { executed: false, reason: "BLOCKED: METATRADER LIVE NOT CONNECTED" };
  }

  if (trade.decision === "WAIT") {
    return { executed: false, reason: "SKIPPED: MARKET STATUS IS CONSOLIDATION OR RE-RETRIEVING" };
  }

  const active = getActivePositions();

  // Validate limits & controls
  if (active.length >= settings.maxOpenTrades) {
    return { executed: false, reason: `LIMIT: MAXIMUM OPEN POSITIONS EXCEEDED (${settings.maxOpenTrades})` };
  }

  // Avoid duplicates on same symbol
  const hasExistingSymbol = active.some(p => p.symbol.toUpperCase() === trade.symbol.toUpperCase());
  if (hasExistingSymbol) {
    return { executed: false, reason: `DUPLICATE: LIVE POSITION HELD ALREADY ON ${trade.symbol.toUpperCase()}` };
  }

  // Prevent Overtrading
  if (getDailyTradeCount() >= settings.maxDailyTrades) {
    return { executed: false, reason: `OVERTRADING INHIBITED: DAILY LIMIT REACHED (${settings.maxDailyTrades})` };
  }

  // Cooldown Protection (Revenge filter)
  const cooldown = checkRevengeCooldown();
  if (cooldown.isBlocked) {
    const mins = Math.ceil(cooldown.remainingMs / 60000);
    return { executed: false, reason: `REVENGE RECOVERY MODE: COOLDOWN ENGAGED (${mins} mins remaining)` };
  }

  // Risk Limit Protection check
  // Cumulative loss today
  const logs = getClosedTradeLogs();
  const today = new Date().toDateString();
  const todayLoss = logs
    .filter(l => new Date(l.timestamp).toDateString() === today && l.profit < 0)
    .reduce((sum, l) => sum + Math.abs(l.profit), 0);
  const maxLossAmount = settings.accountBalance * (settings.maxDailyLossPercent / 100);
  if (todayLoss >= maxLossAmount) {
    return { executed: false, reason: `THRESHOLD ERROR: DAILY MAX DRAWDOWN SHIELDED OR TRIGGERED ($${todayLoss.toFixed(2)} LOST)` };
  }

  // Modes Check
  if (!forceManualConfirm) {
    if (settings.mode === "manual") {
      return { executed: false, reason: "AWAITING USER: SYSTEM CONFIGURED FOR MANUAL CONFIRMATION" };
    }
    if (settings.mode === "semi-auto" && trade.confidenceScore < settings.minConfidence) {
      return { executed: false, reason: `REJECTED: CONFIDENCE (${trade.confidenceScore}%) BELOW USER SELECTION (${settings.minConfidence}%)` };
    }
  }

  // Extract simulated execution price inside EntryZone block
  const isJpy = trade.symbol.toUpperCase().includes("JPY");
  let executionPrice = trade.stopLoss;
  if (trade.decision === "BUY") {
    // Slop premium: place entry slightly above stop loss as suggested by structure
    const pipFactor = isJpy ? 0.01 : 0.0001;
    executionPrice = trade.stopLoss + (Math.abs(trade.takeProfit - trade.stopLoss) * 0.3);
  } else {
    const pipFactor = isJpy ? 0.01 : 0.0001;
    executionPrice = trade.stopLoss - (Math.abs(trade.stopLoss - trade.takeProfit) * 0.3);
  }

  // Round precisely
  executionPrice = parseFloat(executionPrice.toFixed(isJpy ? 3 : 5));

  const finalLot = calculateLotSize(trade.symbol, executionPrice, trade.stopLoss, settings);

  const newPosition: Position = {
    id: `pos_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    symbol: trade.symbol,
    type: trade.decision,
    entryPrice: executionPrice,
    currentPrice: executionPrice,
    stopLoss: trade.stopLoss,
    takeProfit: trade.takeProfit,
    lotSize: finalLot,
    riskPercent: settings.riskPercent,
    confidenceScore: trade.confidenceScore,
    timestamp: new Date().toISOString(),
    profit: 0,
    pipsProfit: 0,
    reasoning: trade.tradeExplanation,
  };

  const updatedPositions = [...active, newPosition];
  saveActivePositions(updatedPositions);

  return { executed: true, reason: `ORDER ROUTED: ${newPosition.type} ${newPosition.lotSize} LOTS ${newPosition.symbol} FILED SECURELY.`, position: newPosition };
}

// Periodically update active trade prices, handle TP / SL / Trailing stop
export function tickAndSyncPositions() {
  const positions = getActivePositions();
  const settings = getSavedSettings();
  if (positions.length === 0) return;

  const logs = getClosedTradeLogs();
  const updatedPositions: Position[] = [];
  const closedLogsToSave: ClosedTradeLog[] = [];

  for (const pos of positions) {
    const isJpy = pos.symbol.toUpperCase().includes("JPY");
    const pipScale = isJpy ? 0.01 : 0.0001;
    
    // Simulate minor live fluctuation
    // 60% probability to continue in direction of TP, 40% against
    const dirFactor = Math.random() > 0.4 ? 1 : -1;
    const priceChangeMultiplier = pos.type === "BUY" ? dirFactor : -dirFactor;
    // Pip movement between -2 to +4 pips
    const pipMove = (Math.random() * 6 - 2) * priceChangeMultiplier;
    
    let nextPrice = pos.currentPrice + (pipMove * pipScale);
    nextPrice = parseFloat(nextPrice.toFixed(isJpy ? 3 : 5));

    // Calculate updated pip and USD profit
    const entryDiff = pos.type === "BUY" ? (nextPrice - pos.entryPrice) : (pos.entryPrice - nextPrice);
    const pipsProfit = entryDiff / pipScale;
    const profit = parseFloat((pipsProfit * pos.lotSize * 10).toFixed(2));

    let slValue = pos.stopLoss;
    let hasMovedBE = pos.hasMovedToBreakEven || false;

    // Check Auto Break-even
    if (settings.breakEvenRatio > 0 && !hasMovedBE) {
      const riskPips = Math.abs(pos.entryPrice - pos.stopLoss) / pipScale;
      if (pipsProfit >= (riskPips * settings.breakEvenRatio)) {
        slValue = pos.entryPrice;
        hasMovedBE = true;
      }
    }

    // Check Trailing Stop
    if (settings.trailingStopPips > 0 && pipsProfit > settings.trailingStopPips) {
      if (pos.type === "BUY") {
        const potentialSL = nextPrice - (settings.trailingStopPips * pipScale);
        if (potentialSL > slValue) {
          slValue = parseFloat(potentialSL.toFixed(isJpy ? 3 : 5));
        }
      } else {
        const potentialSL = nextPrice + (settings.trailingStopPips * pipScale);
        if (potentialSL < slValue) {
          slValue = parseFloat(potentialSL.toFixed(isJpy ? 3 : 5));
        }
      }
    }

    // Check Trigger Conditions
    let triggerCloseStatus: "TP" | "SL" | null = null;
    if (pos.type === "BUY") {
      if (nextPrice >= pos.takeProfit) triggerCloseStatus = "TP";
      else if (nextPrice <= slValue) triggerCloseStatus = "SL";
    } else {
      if (nextPrice <= pos.takeProfit) triggerCloseStatus = "TP";
      else if (nextPrice >= slValue) triggerCloseStatus = "SL";
    }

    if (triggerCloseStatus) {
      // Create closed log item
      const closeLog: ClosedTradeLog = {
        id: pos.id,
        symbol: pos.symbol,
        type: pos.type,
        entryPrice: pos.entryPrice,
        closePrice: triggerCloseStatus === "TP" ? pos.takeProfit : slValue,
        stopLoss: pos.stopLoss,
        takeProfit: pos.takeProfit,
        lotSize: pos.lotSize,
        profit: triggerCloseStatus === "TP" ? parseFloat((Math.abs(pos.takeProfit - pos.entryPrice) / pipScale * pos.lotSize * 10).toFixed(2)) : -parseFloat((Math.abs(pos.entryPrice - slValue) / pipScale * pos.lotSize * 10).toFixed(2)),
        timestamp: new Date().toISOString(),
        executionTime: pos.timestamp,
        reasoning: pos.reasoning,
        status: triggerCloseStatus,
      };
      
      // Fine-tune sign of profit
      if (triggerCloseStatus === "SL") {
        closeLog.profit = -Math.abs(closeLog.profit);
      } else {
        closeLog.profit = Math.abs(closeLog.profit);
      }

      closedLogsToSave.push(closeLog);
    } else {
      // Keep Position Live
      updatedPositions.push({
        ...pos,
        currentPrice: nextPrice,
        pipsProfit,
        profit,
        stopLoss: slValue,
        hasMovedToBreakEven: hasMovedBE,
      });
    }
  }

  if (closedLogsToSave.length > 0) {
    const freshLogs = [...closedLogsToSave, ...logs];
    saveClosedTradeLogs(freshLogs.slice(0, 100)); // limit 100 total logs
  }
  
  saveActivePositions(updatedPositions);
}

// Completely liquidate single position manually
export function liquidatePosition(positionId: string, status: "LIQUIDATED" | "DYNAMIC_CLOSE"= "LIQUIDATED") {
  const active = getActivePositions();
  const logs = getClosedTradeLogs();
  
  const target = active.find(p => p.id === positionId);
  if (!target) return;
  
  const nextActive = active.filter(p => p.id !== positionId);
  
  const closeLog: ClosedTradeLog = {
    id: target.id,
    symbol: target.symbol,
    type: target.type,
    entryPrice: target.entryPrice,
    closePrice: target.currentPrice,
    stopLoss: target.stopLoss,
    takeProfit: target.takeProfit,
    lotSize: target.lotSize,
    profit: target.profit,
    timestamp: new Date().toISOString(),
    executionTime: target.timestamp,
    reasoning: target.reasoning,
    status,
  };
  
  saveClosedTradeLogs([closeLog, ...logs].slice(0, 100));
  saveActivePositions(nextActive);
}

// Emergency STOP / Force Liquidation of EVERYTHING
export function invokeEmergencyStop() {
  const settings = getSavedSettings();
  const active = getActivePositions();
  const logs = getClosedTradeLogs();

  const closedLogs: ClosedTradeLog[] = active.map(p => ({
    id: p.id,
    symbol: p.symbol,
    type: p.type,
    entryPrice: p.entryPrice,
    closePrice: p.currentPrice,
    stopLoss: p.stopLoss,
    takeProfit: p.takeProfit,
    lotSize: p.lotSize,
    profit: p.profit,
    timestamp: new Date().toISOString(),
    executionTime: p.timestamp,
    reasoning: p.reasoning,
    status: "LIQUIDATED"
  }));

  saveClosedTradeLogs([...closedLogs, ...logs].slice(0, 100));
  saveActivePositions([]);

  // Enable emergency stop trigger flag
  saveSettings({
    ...settings,
    isEnabled: false,
    emergencyStopActive: true
  });
}
