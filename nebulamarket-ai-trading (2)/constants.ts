
export const INITIAL_BALANCE = 50000; // USD
export const CRON_INTERVAL_MS = 60000; // Run analysis every 60 seconds (adjusted for rate limits)
export const PRICE_TICK_INTERVAL_MS = 1000; // Update chart price every second

export const ASSETS = {
  // --- CRYPTO (Matched to Binance) ---
  BTCUSD: {
    NAME: "Bitcoin",
    INITIAL_PRICE: 97500.00,
    CONTRACT_SIZE: 1, // 1 Lot = 1 BTC
    PIP_VALUE: 1, 
    DEFAULT_STOP_LOSS: 500.00,
    DEFAULT_TAKE_PROFIT: 1000.00,
    SPREAD: 10.00
  },
  ETHUSD: {
    NAME: "Ethereum",
    INITIAL_PRICE: 2850.00,
    CONTRACT_SIZE: 10, 
    PIP_VALUE: 1, 
    DEFAULT_STOP_LOSS: 25.00,
    DEFAULT_TAKE_PROFIT: 50.00,
    SPREAD: 2.00
  },
  SOLUSD: {
    NAME: "Solana",
    INITIAL_PRICE: 165.00,
    CONTRACT_SIZE: 100,
    PIP_VALUE: 1,
    DEFAULT_STOP_LOSS: 2.00,
    DEFAULT_TAKE_PROFIT: 5.00,
    SPREAD: 0.15
  },
  DOGEUSD: {
    NAME: "Dogecoin",
    INITIAL_PRICE: 0.28,
    CONTRACT_SIZE: 10000,
    PIP_VALUE: 1,
    DEFAULT_STOP_LOSS: 0.01,
    DEFAULT_TAKE_PROFIT: 0.02,
    SPREAD: 0.0001
  },
  XRPUSD: {
    NAME: "Ripple",
    INITIAL_PRICE: 2.45,
    CONTRACT_SIZE: 1000,
    PIP_VALUE: 1,
    DEFAULT_STOP_LOSS: 0.05,
    DEFAULT_TAKE_PROFIT: 0.10,
    SPREAD: 0.001
  },
  ADAUSD: {
    NAME: "Cardano",
    INITIAL_PRICE: 0.75,
    CONTRACT_SIZE: 1000,
    PIP_VALUE: 1,
    DEFAULT_STOP_LOSS: 0.02,
    DEFAULT_TAKE_PROFIT: 0.05,
    SPREAD: 0.001
  },
  AVAXUSD: {
    NAME: "Avalanche",
    INITIAL_PRICE: 32.50,
    CONTRACT_SIZE: 100,
    PIP_VALUE: 1,
    DEFAULT_STOP_LOSS: 1.00,
    DEFAULT_TAKE_PROFIT: 2.00,
    SPREAD: 0.05
  },
  DOTUSD: {
    NAME: "Polkadot",
    INITIAL_PRICE: 6.20,
    CONTRACT_SIZE: 100,
    PIP_VALUE: 1,
    DEFAULT_STOP_LOSS: 0.20,
    DEFAULT_TAKE_PROFIT: 0.50,
    SPREAD: 0.02
  },
  LINKUSD: {
    NAME: "Chainlink",
    INITIAL_PRICE: 14.50,
    CONTRACT_SIZE: 100,
    PIP_VALUE: 1,
    DEFAULT_STOP_LOSS: 0.50,
    DEFAULT_TAKE_PROFIT: 1.00,
    SPREAD: 0.03
  },
  LTCUSD: {
    NAME: "Litecoin",
    INITIAL_PRICE: 105.00,
    CONTRACT_SIZE: 10,
    PIP_VALUE: 1,
    DEFAULT_STOP_LOSS: 2.00,
    DEFAULT_TAKE_PROFIT: 4.00,
    SPREAD: 0.10
  }
};

export const SIMULATION_DISCLAIMER = "This is a PAPER TRADING simulation. No real money is involved.";
