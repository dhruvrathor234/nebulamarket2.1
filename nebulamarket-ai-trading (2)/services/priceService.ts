
import { Symbol, MarketDetails } from '../types';
import { ASSETS } from '../constants';

// --- STATE CACHE ---
interface MarketCache {
  price: number;
  high: number;
  low: number;
  volume: number;
  openPrice: number;
  initialized: boolean;
}

const cache: Record<string, MarketCache> = {};

// Initialize Cache with default values
(Object.keys(ASSETS) as Symbol[]).forEach(sym => {
  const initial = ASSETS[sym].INITIAL_PRICE;
  cache[sym] = {
    price: initial,
    high: initial * 1.005,
    low: initial * 0.995,
    volume: Math.floor(Math.random() * 100000),
    openPrice: initial,
    initialized: false
  };
});

// --- WEBSOCKET CONNECTION (REAL-TIME) ---
let ws: WebSocket | null = null;

// Map Internal Symbols to Binance Stream Symbols
const symbolMap: Record<string, Symbol> = {
    'btcusdt': 'BTCUSD',
    'ethusdt': 'ETHUSD',
    'solusdt': 'SOLUSD',
    'dogeusdt': 'DOGEUSD',
    'xrpusdt': 'XRPUSD',
    'adausdt': 'ADAUSD',
    'avaxusdt': 'AVAXUSD',
    'dotusdt': 'DOTUSD',
    'linkusdt': 'LINKUSD',
    'ltcusdt': 'LTCUSD'
};

const connectStream = () => {
    if (ws) return;

    const streams = Object.keys(symbolMap).map(s => `${s}@ticker`).join('/');
    const wsUrl = `wss://stream.binance.com:9443/ws/${streams}`;

    ws = new WebSocket(wsUrl);

    ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        // Binance Payload: s: symbol, c: close, h: high, l: low, v: volume, o: open
        if (message.s) {
            const streamSymbol = message.s.toLowerCase();
            const targetSymbol = symbolMap[streamSymbol];
            
            if (targetSymbol && cache[targetSymbol]) {
                const livePrice = parseFloat(message.c);
                
                cache[targetSymbol].price = livePrice;
                cache[targetSymbol].high = parseFloat(message.h);
                cache[targetSymbol].low = parseFloat(message.l);
                cache[targetSymbol].volume = parseFloat(message.v);
                cache[targetSymbol].openPrice = parseFloat(message.o);
                cache[targetSymbol].initialized = true;
            }
        }
    };

    ws.onclose = () => {
        ws = null;
        setTimeout(connectStream, 5000);
    };

    ws.onerror = () => {
        if(ws) ws.close();
    };
};

connectStream();

// --- PUBLIC API ---

// Critical: Returns the absolute latest price from cache for execution
export const getLatestPrice = (symbol: Symbol): number => {
  return cache[symbol]?.price || ASSETS[symbol].INITIAL_PRICE;
};

export const fetchRealPrice = async (symbol: Symbol): Promise<number> => {
  return getLatestPrice(symbol);
};

export const fetchMarketDetails = async (symbol: Symbol): Promise<MarketDetails> => {
   const data = cache[symbol];
   const asset = ASSETS[symbol];
   const spread = asset.SPREAD || 0.01;
   
   const halfSpread = spread / 2;
   const bid = data.price - halfSpread;
   const ask = data.price + halfSpread;
   
   const change24h = data.price - data.openPrice;
   const change24hPercent = (change24h / data.openPrice) * 100;

   return {
     price: data.price,
     bid,
     ask,
     high: data.high,
     low: data.low,
     volume: data.volume,
     change24h,
     change24hPercent
   };
};
