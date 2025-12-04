
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Pause, LayoutDashboard, Radio, Server, ShieldAlert, Cpu } from 'lucide-react';
import { analyzeMarket } from './services/geminiService';
import { analyzeTechnical } from './services/technicalService';
import { fetchMarketDetails, getLatestPrice } from './services/priceService';
import WalletModal from './components/WalletModal';
import Navigation from './components/Navigation';
import LoginScreen from './components/LoginScreen';

// Views
import DashboardView from './components/views/DashboardView';
import TerminalView from './components/views/TerminalView';
import IntelligenceView from './components/views/IntelligenceView';
import PortfolioView from './components/views/PortfolioView';

import { 
  BotState, 
  Trade, 
  TradeType, 
  MarketAnalysis, 
  RiskSettings,
  Symbol,
  View,
  MarketDetails,
  BotStrategy
} from './types';
import { 
  INITIAL_BALANCE, 
  CRON_INTERVAL_MS, 
  SIMULATION_DISCLAIMER,
  ASSETS
} from './constants';

const App: React.FC = () => {
  // --- Auth State ---
  const [user, setUser] = useState<{ email: string } | null>(() => {
    const saved = localStorage.getItem('nebula_user');
    return saved ? JSON.parse(saved) : null;
  });

  // --- Global State ---
  const [currentView, setCurrentView] = useState<View>('DASHBOARD');
  
  // Trading State
  const [activeSymbol, setActiveSymbol] = useState<Symbol>('BTCUSD');
  const [enabledSymbols, setEnabledSymbols] = useState<Set<Symbol>>(new Set(['BTCUSD'])); 
  
  const [botState, setBotState] = useState<BotState>({
    isRunning: false,
    strategy: 'SENTIMENT', // Default Strategy
    balance: INITIAL_BALANCE,
    equity: INITIAL_BALANCE,
    lastRunTime: null,
    statusMessage: "System Standby",
  });

  const [walletModal, setWalletModal] = useState<{ isOpen: boolean; type: 'deposit' | 'withdraw' }>({ 
    isOpen: false, 
    type: 'deposit' 
  });

  const [riskSettings, setRiskSettings] = useState<Record<Symbol, RiskSettings>>(() => {
    const initial: any = {};
    (Object.keys(ASSETS) as Symbol[]).forEach(sym => {
      initial[sym] = { 
        riskPercentage: 1.0, 
        stopLossDistance: ASSETS[sym].DEFAULT_STOP_LOSS,
        takeProfitDistance: ASSETS[sym].DEFAULT_TAKE_PROFIT 
      };
    });
    return initial;
  });

  // Simplified prices for UI display (updated via interval)
  const [prices, setPrices] = useState<Record<Symbol, number>>(() => {
    const initial: any = {};
    (Object.keys(ASSETS) as Symbol[]).forEach(sym => {
      initial[sym] = ASSETS[sym].INITIAL_PRICE;
    });
    return initial;
  });

  // Advanced data for Dashboard
  const [marketDetails, setMarketDetails] = useState<Record<Symbol, MarketDetails>>(() => {
    const initial: any = {};
    (Object.keys(ASSETS) as Symbol[]).forEach(sym => {
      initial[sym] = { 
        price: ASSETS[sym].INITIAL_PRICE, 
        bid: ASSETS[sym].INITIAL_PRICE, 
        ask: ASSETS[sym].INITIAL_PRICE, 
        high: ASSETS[sym].INITIAL_PRICE, 
        low: ASSETS[sym].INITIAL_PRICE, 
        volume: 0,
        change24h: 0,
        change24hPercent: 0
      };
    });
    return initial;
  });

  const [trades, setTrades] = useState<Trade[]>([]);
  const [analyses, setAnalyses] = useState<Record<string, MarketAnalysis | null>>({});
  const [logs, setLogs] = useState<any[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Refs for Bot Loop
  const botStateRef = useRef(botState);
  const tradesRef = useRef(trades);
  const riskSettingsRef = useRef(riskSettings);
  const enabledSymbolsRef = useRef(enabledSymbols);
  
  useEffect(() => {
    botStateRef.current = botState;
    tradesRef.current = trades;
    riskSettingsRef.current = riskSettings;
    enabledSymbolsRef.current = enabledSymbols;
  }, [botState, trades, riskSettings, enabledSymbols]);

  // --- Logic ---
  const handleLogin = (email: string) => {
    const newUser = { email };
    setUser(newUser);
    localStorage.setItem('nebula_user', JSON.stringify(newUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('nebula_user');
    setBotState(prev => ({ ...prev, isRunning: false }));
  };

  const addLog = (message: string, type: 'info' | 'success' | 'error' | 'warning' = 'info') => {
    const time = new Date().toLocaleTimeString('en-US', { hour12: false });
    setLogs(prev => [...prev.slice(-99), { id: Date.now(), time, message, type }]);
  };

  const handleWalletConfirm = (amount: number) => {
    const isDeposit = walletModal.type === 'deposit';
    setBotState(prev => {
        const newBalance = isDeposit ? prev.balance + amount : prev.balance - amount;
        const newEquity = isDeposit ? prev.equity + amount : prev.equity - amount;
        return { ...prev, balance: newBalance, equity: newEquity };
    });
    addLog(`Wallet: ${isDeposit ? 'Deposited' : 'Withdrew'} $${amount.toFixed(2)}`, "success");
  };

  // --- EXECUTION ENGINE ---
  const handleManualOpen = (type: TradeType, lots: number, slDist: number, tpDist: number) => {
    const sym = activeSymbol;
    const executionPrice = getLatestPrice(sym);
    
    if (lots <= 0) {
        addLog(`Manual Trade Failed: Invalid lot size.`, "error");
        return;
    }

    const stopLossPrice = type === TradeType.BUY 
        ? executionPrice - slDist 
        : executionPrice + slDist;
        
    const takeProfitPrice = type === TradeType.BUY
        ? executionPrice + tpDist
        : executionPrice - tpDist;

    const newTrade: Trade = {
        id: crypto.randomUUID(),
        symbol: sym,
        type: type,
        entryPrice: executionPrice,
        lotSize: lots,
        stopLoss: stopLossPrice,
        takeProfit: takeProfitPrice,
        riskPercentage: 0,
        openTime: Date.now(),
        status: 'OPEN',
        pnl: 0
    };

    setTrades(prev => [...prev, newTrade]);
    addLog(`[${sym}] Manual ${type} Executed. ${lots} Lots @ ${executionPrice.toFixed(2)}`, "success");
  };

  const handleManualClose = (tradeId: string) => {
      const trade = tradesRef.current.find(t => t.id === tradeId);
      if (!trade || trade.status !== 'OPEN') return;
      
      const currentPrice = getLatestPrice(trade.symbol);
      const contractSize = ASSETS[trade.symbol].CONTRACT_SIZE;
      
      const diff = trade.type === TradeType.BUY 
        ? currentPrice - trade.entryPrice 
        : trade.entryPrice - currentPrice;
      
      const pnl = diff * contractSize * trade.lotSize;

      const closedTrade: Trade = {
          ...trade,
          status: 'CLOSED',
          closePrice: currentPrice,
          closeTime: Date.now(),
          pnl: pnl
      };

      setTrades(prev => prev.map(t => t.id === tradeId ? closedTrade : t));
      
      setBotState(prev => ({
          ...prev,
          balance: prev.balance + pnl,
          equity: prev.balance + pnl
      }));

      addLog(`[${trade.symbol}] Manual Close. PnL: $${pnl.toFixed(2)}`, pnl >= 0 ? "success" : "warning");
  };

  const handleUpdateTrade = (tradeId: string, newSL: number, newTP: number) => {
    setTrades(prev => prev.map(t => {
      if (t.id === tradeId) {
        return { ...t, stopLoss: newSL, takeProfit: newTP };
      }
      return t;
    }));
    addLog(`[Trade Updated] Adjusted SL/TP for trade #${tradeId.slice(0,4)}`, "info");
  };

  const processSymbolLogic = useCallback(async (sym: Symbol, onlyAnalyze: boolean = false) => {
      try {
        if (onlyAnalyze) setIsAnalyzing(true);
        
        // Determine Logic Strategy
        const currentStrategy = botStateRef.current.strategy;
        let analysis: MarketAnalysis;

        if (currentStrategy === 'TECHNICAL_V2') {
           // Bot 2.0 Logic (No Gemini, purely technical)
           analysis = await analyzeTechnical(sym);
        } else {
           // Original Sentiment Bot
           analysis = await analyzeMarket(sym);
        }
        
        // Handle Rate Limit Gracefully (only applies to Gemini)
        if (analysis.reasoning === "Rate limit" && currentStrategy === 'SENTIMENT') {
            if (onlyAnalyze) {
                addLog(`[${sym}] Analysis Skipped: Rate Limit. Try again in 30s.`, "warning");
                setIsAnalyzing(false);
            }
            return;
        }

        setAnalyses(prev => ({ ...prev, [sym]: analysis }));
        
        if (onlyAnalyze) {
           addLog(`[${sym}] ${currentStrategy === 'TECHNICAL_V2' ? 'Bot 2.0' : 'Sentiment'} Analysis Complete. Signal: ${analysis.decision}`, "success");
           setIsAnalyzing(false);
           return;
        }

        const currentTrades = tradesRef.current;
        const activeTrade = currentTrades.find(t => t.status === 'OPEN' && t.symbol === sym);
        const price = getLatestPrice(sym);
        const risk = riskSettingsRef.current[sym];

        // Reversal Logic
        if (activeTrade) {
           if (
            (activeTrade.type === TradeType.BUY && analysis.decision === TradeType.SELL) ||
            (activeTrade.type === TradeType.SELL && analysis.decision === TradeType.BUY)
          ) {
            const contractSize = ASSETS[sym].CONTRACT_SIZE;
            const diff = activeTrade.type === TradeType.BUY ? price - activeTrade.entryPrice : activeTrade.entryPrice - price;
            const pnl = diff * contractSize * activeTrade.lotSize;
            
            const closedTrade: Trade = {
              ...activeTrade,
              status: 'CLOSED',
              closePrice: price,
              closeTime: Date.now(),
              pnl
            };

            setTrades(prev => prev.map(t => t.id === closedTrade.id ? closedTrade : t));
            setBotState(prev => ({ ...prev, balance: prev.balance + pnl }));
            addLog(`[${sym}] Closed ${activeTrade.type} on reversal. PnL: $${pnl.toFixed(2)}`, pnl >= 0 ? "success" : "warning");
            return;
          }
        }

        const SENTIMENT_THRESHOLD = 0.1;
        // Entry Logic
        // For Technical Bot, we trust the decision blindly (Signal is binary). 
        // For Sentiment Bot, we check the score threshold.
        const shouldEnter = currentStrategy === 'TECHNICAL_V2' 
            ? analysis.decision !== TradeType.HOLD
            : (analysis.decision !== TradeType.HOLD && Math.abs(analysis.sentimentScore) >= SENTIMENT_THRESHOLD);

        if (!activeTrade && shouldEnter) {
            
            const riskAmount = (botStateRef.current.balance * risk.riskPercentage) / 100;
            const contractSize = ASSETS[sym].CONTRACT_SIZE;
            const lotSize = Number((riskAmount / (risk.stopLossDistance * contractSize)).toFixed(2));
            
            if (lotSize <= 0) {
               addLog(`[${sym}] Lot size too small. skipping.`, "warning");
               return;
            }

            const stopLossPrice = analysis.decision === TradeType.BUY 
              ? price - risk.stopLossDistance 
              : price + risk.stopLossDistance;

            const takeProfitPrice = analysis.decision === TradeType.BUY
              ? price + risk.takeProfitDistance
              : price - risk.takeProfitDistance;

            const newTrade: Trade = {
              id: crypto.randomUUID(),
              symbol: sym,
              type: analysis.decision,
              entryPrice: price,
              lotSize: lotSize,
              stopLoss: stopLossPrice,
              takeProfit: takeProfitPrice,
              riskPercentage: risk.riskPercentage,
              openTime: Date.now(),
              status: 'OPEN',
              pnl: 0
            };
            
            setTrades(prev => [...prev, newTrade]);
            addLog(`[${sym}] ${currentStrategy === 'TECHNICAL_V2' ? 'Bot 2.0' : 'AI'} Opened ${analysis.decision} ${lotSize} Lots`, "success");
        }
      } catch (error) {
        console.error(error);
        if (onlyAnalyze) setIsAnalyzing(false);
      }
  }, []);

  // --- Realtime Price & PnL Loop ---
  useEffect(() => {
    // High frequency tick loop
    const interval = setInterval(async () => {
      const allSymbols = Object.keys(ASSETS) as Symbol[];
      let floatingPL = 0;
      let closedTradesDueToSLTP: Trade[] = [];
      let currentTrades = [...tradesRef.current];
      
      const newPrices: any = {};
      const newDetails: any = { ...marketDetails };
      
      allSymbols.forEach(sym => {
          const p = getLatestPrice(sym);
          newPrices[sym] = p;
      });
      
      await Promise.all(allSymbols.map(async (sym) => {
        newDetails[sym] = await fetchMarketDetails(sym);
      }));

      setPrices(newPrices);
      setMarketDetails(newDetails);

      currentTrades = currentTrades.map(trade => {
        if (trade.status === 'OPEN') {
          const currentPrice = newPrices[trade.symbol];
          const contractSize = ASSETS[trade.symbol].CONTRACT_SIZE;
          const diff = trade.type === TradeType.BUY 
            ? currentPrice - trade.entryPrice 
            : trade.entryPrice - currentPrice;
          const profit = diff * contractSize * trade.lotSize; 
          floatingPL += profit;

          let slHit = false;
          if (trade.type === TradeType.BUY && currentPrice <= trade.stopLoss) slHit = true;
          if (trade.type === TradeType.SELL && currentPrice >= trade.stopLoss) slHit = true;

          let tpHit = false;
          if (trade.takeProfit) {
            if (trade.type === TradeType.BUY && currentPrice >= trade.takeProfit) tpHit = true;
            if (trade.type === TradeType.SELL && currentPrice <= trade.takeProfit) tpHit = true;
          }

          if (slHit || tpHit) {
             const closedPnl = profit;
             const closedTrade: Trade = {
                ...trade,
                status: 'CLOSED',
                closePrice: currentPrice,
                closeTime: Date.now(),
                pnl: closedPnl
             };
             closedTradesDueToSLTP.push(closedTrade);
             return closedTrade;
          }
          return { ...trade, pnl: profit };
        }
        return trade;
      });

      setTrades(currentTrades);

      if (closedTradesDueToSLTP.length > 0) {
        const totalClosedPL = closedTradesDueToSLTP.reduce((sum, t) => sum + (t.pnl || 0), 0);
        setBotState(prev => ({
           ...prev,
           balance: prev.balance + totalClosedPL,
           equity: prev.balance + totalClosedPL + floatingPL
        }));
        closedTradesDueToSLTP.forEach(t => {
           const isProfit = (t.pnl || 0) > 0;
           addLog(`[${t.symbol}] ${isProfit ? 'TP Hit' : 'SL Hit'} Closed ${t.type}`, isProfit ? "success" : "error");
        });
      } else {
         setBotState(prev => ({ ...prev, equity: prev.balance + floatingPL }));
      }

    }, 250); 

    return () => clearInterval(interval);
  }, []); 

  // --- Bot Execution Loop ---
  const executeBotLoop = useCallback(async () => {
    if (!botStateRef.current.isRunning) return;
    const tradingSymbols = Array.from(enabledSymbolsRef.current);
    if (tradingSymbols.length === 0) return;
    
    // Check strategy
    const strategy = botStateRef.current.strategy;

    if (strategy === 'TECHNICAL_V2') {
        // Technical analysis is fast, we can run them concurrently or quickly
        // No rate limits to worry about
        for (const sym of tradingSymbols) {
             await processSymbolLogic(sym, false);
             // Tiny delay to simulate processing
             await new Promise(r => setTimeout(r, 200));
        }
    } else {
        // Sentiment (Gemini) - Slow down for rate limits
        for (let i = 0; i < tradingSymbols.length; i++) {
            const sym = tradingSymbols[i];
            await processSymbolLogic(sym, false);
            await new Promise(resolve => setTimeout(resolve, 6000)); 
        }
    }
    
    setBotState(prev => ({ ...prev, lastRunTime: Date.now() }));
  }, [processSymbolLogic]);

  useEffect(() => {
    let intervalId: any;
    if (botState.isRunning) {
      // Adjust interval based on strategy
      const interval = botState.strategy === 'TECHNICAL_V2' ? 2000 : CRON_INTERVAL_MS;
      intervalId = setInterval(executeBotLoop, interval);
    }
    return () => clearInterval(intervalId);
  }, [botState.isRunning, botState.strategy, executeBotLoop]);

  // --- Toggle Bot ---
  const toggleGlobalBot = () => {
    if (!process.env.API_KEY && botState.strategy === 'SENTIMENT') {
      alert("Please provide an API Key for Sentiment Analysis.");
      return;
    }
    if (!botState.isRunning) {
      setBotState(prev => ({ ...prev, isRunning: true, statusMessage: `System Online [${prev.strategy}]` }));
      addLog(`${botState.strategy === 'TECHNICAL_V2' ? 'Bot 2.0' : 'AI'} Systems Engaged.`, "success");
      if (enabledSymbols.size === 0) {
        setEnabledSymbols(new Set([activeSymbol]));
      }
    } else {
      setBotState(prev => ({ ...prev, isRunning: false, statusMessage: "Systems Standby" }));
      addLog("Trading Systems Disengaged.", "warning");
    }
  };

  const toggleSymbolBot = (sym: Symbol) => {
    setEnabledSymbols(prev => {
      const next = new Set(prev);
      if (next.has(sym)) {
        next.delete(sym);
        addLog(`[${sym}] Auto-Trading Disabled`, "warning");
      } else {
        next.add(sym);
        addLog(`[${sym}] Auto-Trading Enabled`, "success");
      }
      return next;
    });
  };

  const handleRunAnalysis = async (sym: Symbol) => {
    if (botState.strategy === 'SENTIMENT' && !process.env.API_KEY) {
       alert("API Key missing");
       return;
    }
    await processSymbolLogic(sym, true);
  };

  const handleStrategyChange = (strategy: BotStrategy) => {
     setBotState(prev => ({ ...prev, strategy, isRunning: false }));
     addLog(`Strategy switched to: ${strategy === 'TECHNICAL_V2' ? 'Bot 2.0 (Technical)' : 'Sentiment (Gemini)'}`, "info");
  };

  // --- RENDER ---
  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const allAssets = Object.keys(ASSETS) as Symbol[];

  return (
    <div className="min-h-screen text-slate-200 font-sans selection:bg-blue-500/20 flex flex-col bg-black">
      
      <div className="scanline absolute inset-0 pointer-events-none z-50 opacity-10 mix-blend-overlay"></div>

      <WalletModal 
        isOpen={walletModal.isOpen} 
        type={walletModal.type} 
        currentBalance={botState.balance} 
        onClose={() => setWalletModal(prev => ({ ...prev, isOpen: false }))} 
        onConfirm={handleWalletConfirm} 
      />

      {/* --- HEADER --- */}
      <header className="h-14 border-b border-white/5 bg-black/60 backdrop-blur-xl sticky top-0 z-40 flex items-center justify-between px-6 shadow-lg">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 group cursor-pointer">
            <div className="relative">
              <LayoutDashboard className="text-blue-500 group-hover:text-blue-400 transition-colors" size={20} />
              <div className="absolute inset-0 bg-blue-500/50 blur-lg opacity-0 group-hover:opacity-100 transition-opacity"></div>
            </div>
            <span className="font-bold text-lg tracking-tight text-white font-mono">NEBULA<span className="text-blue-500">MARKET</span></span>
          </div>
          
          <div className="h-6 w-px bg-white/10 mx-2 skew-x-12 hidden md:block"></div>
          
          <div className="hidden md:flex items-center gap-6 text-[10px] font-mono font-medium text-slate-400">
             <div className="flex items-center gap-2">
                <div className={`relative w-2 h-2 rounded-full ${botState.isRunning ? 'bg-emerald-500' : 'bg-rose-500'}`}>
                  {botState.isRunning && <div className="absolute inset-0 rounded-full bg-emerald-500 animate-ping"></div>}
                </div>
                <span className={botState.isRunning ? "text-emerald-400" : "text-rose-400"}>
                  {botState.isRunning ? `ONLINE [${botState.strategy === 'TECHNICAL_V2' ? 'V2' : 'V1'}]` : "SYSTEM OFFLINE"}
                </span>
             </div>
             <div className="flex items-center gap-2">
                <Radio size={12} className={botState.isRunning ? "text-emerald-400 animate-pulse" : "text-slate-600"} />
                <span>LATENCY: <span className="text-emerald-400">12ms</span></span>
             </div>
             <div className="flex items-center gap-2">
                <Cpu size={12} className="text-slate-500" />
                <span>MODE: <span className={botState.strategy === 'TECHNICAL_V2' ? 'text-purple-400' : 'text-blue-400'}>
                    {botState.strategy === 'TECHNICAL_V2' ? 'BOT 2.0' : 'SENTIMENT'}
                </span></span>
             </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
           <div className="hidden md:flex items-center gap-1 bg-white/5 p-1 rounded-sm border border-white/5">
             <button 
                onClick={() => setWalletModal({ isOpen: true, type: 'deposit' })} 
                className="text-[10px] font-bold text-slate-300 hover:text-emerald-400 px-3 py-1 rounded-sm hover:bg-white/10 transition-colors tracking-wider"
             >
                DEPOSIT
             </button>
             <div className="w-px h-3 bg-white/10"></div>
             <button 
                onClick={() => setWalletModal({ isOpen: true, type: 'withdraw' })} 
                className="text-[10px] font-bold text-slate-300 hover:text-rose-400 px-3 py-1 rounded-sm hover:bg-white/10 transition-colors tracking-wider"
             >
                WITHDRAW
             </button>
           </div>

           <button 
             onClick={toggleGlobalBot} 
             className={`flex items-center gap-2 px-4 py-1.5 rounded-sm text-[10px] font-bold tracking-widest transition-all shadow-lg ${botState.isRunning ? 'bg-rose-500/10 text-rose-400 border border-rose-500/50 hover:bg-rose-500/20 hover:shadow-rose-900/20' : 'bg-emerald-500 text-black border border-emerald-400 hover:bg-emerald-400 hover:shadow-emerald-900/20'}`}
           >
              {botState.isRunning ? <><Pause size={12}/> MASTER STOP</> : <><Play size={12}/> ENGAGE AUTO-PILOT</>}
           </button>
        </div>
      </header>

      {/* --- ASSET TICKER (Always Visible) --- */}
      <div className="h-8 border-b border-white/5 bg-black/40 flex items-center overflow-x-auto custom-scrollbar px-0 z-30">
         <div className="flex w-full">
         {allAssets.map((sym) => {
            const isActive = activeSymbol === sym;
            const price = prices[sym];
            const change = marketDetails[sym]?.change24hPercent || 0;
            return (
              <button 
                key={sym}
                onClick={() => {
                    setActiveSymbol(sym);
                    if(currentView === 'DASHBOARD') setCurrentView('TERMINAL');
                }}
                className={`group flex items-center justify-between gap-3 px-3 py-0 h-8 border-r border-white/5 transition-all min-w-[120px] relative overflow-hidden ${
                  isActive 
                    ? 'bg-white/5 text-blue-400' 
                    : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.02]'
                }`}
              >
                 {isActive && <div className="absolute top-0 left-0 w-full h-[2px] bg-blue-500 shadow-[0_0_10px_#3b82f6]"></div>}
                 
                 <span className={`text-[9px] font-bold tracking-wider ${isActive ? 'text-white' : ''}`}>{sym}</span>
                 
                 <div className="flex items-center gap-2">
                    <span className="text-[9px] font-mono text-slate-200">${price?.toLocaleString()}</span>
                    <span className={`text-[8px] font-mono ${change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {change >= 0 ? '↑' : '↓'}
                    </span>
                 </div>
              </button>
            )
         })}
         </div>
      </div>

      {/* --- MAIN LAYOUT --- */}
      <div className="flex flex-1 overflow-hidden">
        {/* Navigation Sidebar */}
        <Navigation 
           currentView={currentView} 
           onNavigate={setCurrentView} 
           userEmail={user.email}
           onLogout={handleLogout}
        />

        {/* Content Area */}
        <main className="flex-1 bg-black/20 relative overflow-hidden">
             
             {currentView === 'DASHBOARD' && (
                 <DashboardView 
                    botState={botState} 
                    trades={trades} 
                    prices={prices}
                    marketDetails={marketDetails}
                    activeSymbol={activeSymbol}
                    onNavigate={setCurrentView}
                    onSelectSymbol={setActiveSymbol}
                 />
             )}

             {currentView === 'TERMINAL' && (
                 <TerminalView 
                    symbol={activeSymbol}
                    prices={prices}
                    trades={trades}
                    riskSettings={riskSettings[activeSymbol]}
                    balance={botState.balance}
                    onRiskUpdate={(s) => setRiskSettings(prev => ({ ...prev, [activeSymbol]: s }))}
                    onManualTrade={handleManualOpen}
                    onCloseTrade={handleManualClose}
                    onUpdateTrade={handleUpdateTrade}
                    isBotActive={enabledSymbols.has(activeSymbol)}
                    onToggleBot={() => toggleSymbolBot(activeSymbol)}
                    isAnalyzing={isAnalyzing}
                    onAnalyze={() => handleRunAnalysis(activeSymbol)}
                    // Bot 2.0 props
                    activeStrategy={botState.strategy}
                    onSetStrategy={handleStrategyChange}
                 />
             )}

             {currentView === 'INTELLIGENCE' && (
                 <IntelligenceView 
                    activeSymbol={activeSymbol}
                    analysis={analyses[activeSymbol]}
                    isAnalyzing={isAnalyzing}
                    onAnalyze={() => processSymbolLogic(activeSymbol, true)}
                    logs={logs}
                    activeStrategy={botState.strategy}
                 />
             )}

             {currentView === 'PORTFOLIO' && (
                 <PortfolioView 
                   trades={trades} 
                   prices={prices}
                   onCloseTrade={handleManualClose}
                   onUpdateTrade={handleUpdateTrade}
                 />
             )}
        </main>
      </div>

      {/* FOOTER DISCLAIMER */}
      <footer className="fixed bottom-0 w-full bg-black/90 backdrop-blur-md border-t border-white/5 py-1 px-4 text-[9px] text-slate-600 flex justify-between z-50">
          <span className="flex items-center gap-2"><ShieldAlert size={10}/> {SIMULATION_DISCLAIMER}</span>
          <span className="font-mono opacity-50">NEBULAMARKET v5.0.0 [HYBRID_ENGINE]</span>
      </footer>

    </div>
  );
};

export default App;
