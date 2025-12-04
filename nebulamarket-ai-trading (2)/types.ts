
export type Symbol = 
  // --- CRYPTO ---
  | 'BTCUSD' 
  | 'ETHUSD' 
  | 'SOLUSD' 
  | 'DOGEUSD'
  | 'XRPUSD'
  | 'ADAUSD'
  | 'AVAXUSD'
  | 'DOTUSD'
  | 'LINKUSD'
  | 'LTCUSD';

export enum TradeType {
  BUY = 'BUY',
  SELL = 'SELL',
  HOLD = 'HOLD'
}

export type View = 'DASHBOARD' | 'TERMINAL' | 'INTELLIGENCE' | 'PORTFOLIO';
export type BotStrategy = 'SENTIMENT' | 'TECHNICAL_V2';

export interface MarketDetails {
  price: number;
  bid: number;
  ask: number;
  high: number;
  low: number;
  volume: number;
  change24h: number;
  change24hPercent: number;
}

export interface NewsSource {
  title: string;
  url: string;
}

export interface TechnicalIndicators {
  rsi: number;
  pivotState: 0 | 1 | 2 | 3;
  maCrossover: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  trend: 'UP' | 'DOWN';
}

export interface MarketAnalysis {
  symbol: Symbol;
  timestamp: number;
  sentimentScore: number; // -1 (Bearish) to 1 (Bullish)
  sentimentCategory: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
  decision: TradeType;
  reasoning: string;
  sources: NewsSource[];
  // New fields for Bot 2.0
  strategy: BotStrategy;
  technical?: TechnicalIndicators;
}

export interface Trade {
  id: string;
  symbol: Symbol;
  type: TradeType;
  entryPrice: number;
  closePrice?: number;
  lotSize: number;
  stopLoss: number;
  takeProfit?: number; // Added Take Profit
  riskPercentage: number; // For manual trades this might be 0 or derived
  pnl?: number;
  openTime: number;
  closeTime?: number;
  status: 'OPEN' | 'CLOSED';
}

export interface BotState {
  isRunning: boolean;
  strategy: BotStrategy; // Added strategy
  balance: number;
  equity: number;
  lastRunTime: number | null;
  statusMessage: string;
}

export interface RiskSettings {
  riskPercentage: number; // e.g., 1%
  stopLossDistance: number; // Price distance
  takeProfitDistance: number; // Price distance
}

export interface BacktestScenario {
  id: string;
  date: string;
  headline: string;
  sentiment: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
  priceChange: number;
  simulatedPnL: number;
}