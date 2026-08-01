import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface AnalysisResult {
  symbol: string;
  marketBias: string;
  structureAnalysis: string;
  liquidityAnalysis: string;
  keyZonesAnalysis: string;
  entryZone: string;
  stopLoss: number;
  takeProfit: number;
  confirmationTrigger: string;
  confidenceScore: number;
  riskRating: "LOW" | "MEDIUM" | "HIGH";
  tradeExplanation: string;
  decision: "BUY" | "SELL" | "WAIT";
  timeframes?: {
    [key: string]: {
      trend: string;
      structure: string;
    };
  };
}

export async function analyzeCharts(images: string[]): Promise<AnalysisResult> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    You are an advanced AI forex market analyst focused on PRICE ACTION, MARKET STRUCTURE, LIQUIDITY, and HIGH-PROBABILITY TRADE EXECUTION.
    Analyze the provided 6 screenshots across multiple timeframes (H4-M1) and follow these instructions strictly:

    ========================
    KEY ZONES & KEY LEVELS ANALYSIS
    Before generating any signal, identify:
    - Major S/R: Weekly/Daily/H4 Support and Resistance.
    - Supply/Demand: Significant imbalances where price broke structure.
    - Prev Day/Session H/L: PDH, PDL, Asia High/Low, London Open.
    - Psychological: 00 and 50 levels.
    - Liquidity Pools: Equal Highs/Lows (Retail liquidity).
    
    Analyze reaction: Is it a strong rejection, weak rejection, break & retest, or a fake breakout?
    High probability trades MUST react FROM key zones or Break and RETEST them.

    ========================
    PRICE ACTION ANALYSIS
    1. Determine market condition: Bullish trend, Bearish trend, Range, Consolidation, Expansion phase, Manipulation phase.
    2. Analyze market structure: Identify HH/HL, LH/LL, BOS, CHOCH.
    3. Detect liquidity: Analyze Stop hunts, Liquidity grabs, Fake breakouts, Inducement.
    
    Avoid giving entries during obvious manipulation unless confirmation appears.

    ========================
    CANDLESTICK ANALYSIS
    Analyze candle behavior: Strong momentum, Engulfing, Rejection, Pin bars.
    Detect Continuation strength OR Reversal weakness.

    ========================
    ENTRY CONFIRMATION RULES
    ONLY provide trade signals if ALL conditions align:
    FOR BUY: Bullish structure confirmed, Price reacts from support or demand, Bullish confirmation candle appears.
    FOR SELL: Bearish structure confirmed, Price reacts from resistance or supply, Bearish confirmation candle appears.
    DO NOT enter immediately after breakout spikes. Wait for Retest, Rejection, and Confirmation close.

    ========================
    RISK MANAGEMENT & OUTPUT FORMAT
    1. Market Bias: Professional assessment of the current direction.
    2. Structure Analysis: Detail the structure (e.g. "BOS on H1, CHOCH on M15").
    3. Liquidity Analysis: Identify exactly what liquidity was taken.
    4. Key Zones Analysis: Which key level is important, why price is reacting there, and if it's likely to hold.
    5. Entry Zone: Specify a price zone (not an exact price).
    6. Stop Loss: Placed beyond structure.
    7. Take Profit: Minimum 1:2 RR.
    8. Confirmation Trigger: Specific candle or behavior that triggered entry.
    9. Confidence %: Probability (0-100).
    10. Risk Rating: LOW, MEDIUM, or HIGH.
    11. Trade Explanation: Deep reasoning.

    EXTRACT PRECISE PRICE DATA from images. PRECISION: MT5 standard decimals (5 for main, 3 for JPY).
  `;

  const imageParts = images.map(img => {
    // Basic validation for data URL
    const parts = img.split(",");
    if (parts.length < 2) throw new Error("Invalid image data");
    
    return {
      inlineData: {
        mimeType: "image/png",
        data: parts[1],
      }
    };
  });

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { text: prompt },
          ...imageParts
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: [
            "symbol", 
            "marketBias", 
            "structureAnalysis", 
            "liquidityAnalysis", 
            "keyZonesAnalysis",
            "entryZone", 
            "stopLoss", 
            "takeProfit", 
            "confirmationTrigger", 
            "confidenceScore", 
            "riskRating", 
            "tradeExplanation",
            "decision"
          ],
          properties: {
            symbol: { type: Type.STRING },
            marketBias: { type: Type.STRING },
            structureAnalysis: { type: Type.STRING },
            liquidityAnalysis: { type: Type.STRING },
            keyZonesAnalysis: { type: Type.STRING },
            entryZone: { type: Type.STRING },
            stopLoss: { type: Type.NUMBER },
            takeProfit: { type: Type.NUMBER },
            confirmationTrigger: { type: Type.STRING },
            confidenceScore: { type: Type.NUMBER },
            riskRating: { type: Type.STRING, enum: ["LOW", "MEDIUM", "HIGH"] },
            tradeExplanation: { type: Type.STRING },
            decision: { type: Type.STRING, enum: ["BUY", "SELL", "WAIT"] },
            timeframes: {
              type: Type.OBJECT,
              properties: {
                H4: { type: Type.OBJECT, properties: { trend: { type: Type.STRING }, structure: { type: Type.STRING } } },
                H1: { type: Type.OBJECT, properties: { trend: { type: Type.STRING }, structure: { type: Type.STRING } } },
                M15: { type: Type.OBJECT, properties: { trend: { type: Type.STRING }, structure: { type: Type.STRING } } },
                M1: { type: Type.OBJECT, properties: { trend: { type: Type.STRING }, structure: { type: Type.STRING } } },
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty analysis response");
    
    return JSON.parse(text);
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
}
