
import React, { useState, useEffect, useRef } from 'react';
import { BotState, Trade, Symbol, View, MarketDetails } from '../../types';
import StatsCard from '../StatsCard';
import { Wallet, Coins, TrendingUp, Activity, Search, ArrowUp, ArrowDown } from 'lucide-react';
import { ASSETS } from '../../constants';
import TradeLog from '../TradeLog';

interface DashboardViewProps {
  botState: BotState;
  trades: Trade[];
  prices: Record<Symbol, number>;
  marketDetails: Record<Symbol, MarketDetails>;
  activeSymbol: Symbol;
  onNavigate: (view: View) => void;
  onSelectSymbol: (symbol: Symbol) => void;
}

const CATEGORY_TABS = [
  { id: 'ALL', label: 'All Markets' },
  { id: 'CRYPTO', label: 'Crypto' }
];

const getSmartDecimals = (symbol: string, price: number) => {
  if (price < 1) return 5;
  if (price < 10) return 4;
  if (price > 500) return 2;
  return 2;
};

// --- DATA GRID ROW COMPONENT ---
const MarketRow: React.FC<{
  symbol: Symbol;
  data: MarketDetails;
  isActive: boolean;
  onSelect: () => void;
}> = ({ symbol, data, isActive, onSelect }) => {
  const prevPriceRef = useRef(data.price);
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);

  useEffect(() => {
    if (data.price > prevPriceRef.current) setFlash('up');
    else if (data.price < prevPriceRef.current) setFlash('down');
    prevPriceRef.current = data.price;
    const t = setTimeout(() => setFlash(null), 300);
    return () => clearTimeout(t);
  }, [data.price]);

  const decimals = getSmartDecimals(symbol, data.price);
  const spread = (data.ask - data.bid).toFixed(decimals);
  
  return (
    <tr 
      onClick={onSelect}
      className={`
        border-b border-white/5 cursor-pointer text-[11px] font-mono transition-colors
        ${isActive ? 'bg-blue-900/20' : 'hover:bg-white/5'}
        ${flash === 'up' ? 'bg-emerald-500/10' : flash === 'down' ? 'bg-rose-500/10' : ''}
      `}
    >
      <td className="p-2 py-3">
         <span className={`font-bold ${isActive ? 'text-blue-400' : 'text-slate-200'}`}>{symbol}</span>
      </td>
      <td className={`p-2 text-right font-medium ${flash === 'up' ? 'text-emerald-400' : flash === 'down' ? 'text-rose-400' : 'text-slate-300'}`}>
         {data.price.toFixed(decimals)}
      </td>
      <td className="p-2 text-right text-slate-400 hidden sm:table-cell">{data.bid.toFixed(decimals)}</td>
      <td className="p-2 text-right text-slate-400 hidden sm:table-cell">{data.ask.toFixed(decimals)}</td>
      <td className="p-2 text-right text-slate-500 hidden md:table-cell">{spread}</td>
      <td className={`p-2 text-right font-bold ${data.change24hPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
         {data.change24hPercent > 0 ? '+' : ''}{data.change24hPercent.toFixed(2)}%
      </td>
      <td className="p-2 text-right text-slate-400 hidden lg:table-cell">{data.high.toFixed(decimals)}</td>
      <td className="p-2 text-right text-slate-400 hidden lg:table-cell">{data.low.toFixed(decimals)}</td>
      <td className="p-2 text-right text-slate-500 hidden xl:table-cell">
        {(data.volume / 1000).toFixed(1)}K
      </td>
    </tr>
  );
};

const DashboardView: React.FC<DashboardViewProps> = ({ botState, trades, prices, marketDetails, activeSymbol, onNavigate, onSelectSymbol }) => {
  const [activeTab, setActiveTab] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const closedTrades = trades.filter(t => t.status === 'CLOSED');
  const winRate = closedTrades.length > 0 
    ? (closedTrades.filter(t => (t.pnl || 0) > 0).length / closedTrades.length) * 100 
    : 0;
  
  const totalPnL = closedTrades.reduce((acc, t) => acc + (t.pnl || 0), 0);

  const getFilteredAssets = () => {
    const allSymbols = Object.keys(ASSETS) as Symbol[];
    
    let filtered = allSymbols;
    
    // Since only Crypto exists, filtering by 'CRYPTO' is effectively 'ALL', 
    // but we keep logic in case tab selection is desired for UX
    if (activeTab === 'CRYPTO') {
        filtered = allSymbols; // All assets are now crypto
    } 

    if (searchTerm) {
        filtered = filtered.filter(s => s.toLowerCase().includes(searchTerm.toLowerCase()));
    }
    return filtered;
  };

  const displayedAssets = getFilteredAssets();

  return (
    <div className="p-6 space-y-6 animate-fade-in h-full overflow-y-auto custom-scrollbar flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-end flex-shrink-0">
        <div>
           <h1 className="text-2xl font-bold text-white tracking-tight mb-1">Trading Dashboard</h1>
           <p className="text-slate-500 text-xs font-mono">Real-time market data and autonomous systems overview.</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 flex-shrink-0">
        <StatsCard 
            title="Total Equity" 
            value={`$${botState.equity.toLocaleString('en-US', { minimumFractionDigits: 2 })}`} 
            icon={Wallet} 
            trend={botState.equity >= botState.balance ? 'up' : 'down'}
            highlight
        />
        <StatsCard 
            title="Available Margin" 
            value={`$${botState.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`} 
            icon={Coins} 
        />
        <StatsCard 
            title="Net Profit (All Time)" 
            value={`${totalPnL >= 0 ? '+' : ''}$${totalPnL.toFixed(2)}`} 
            icon={TrendingUp}
            trend={totalPnL >= 0 ? 'up' : 'down'}
        />
        <StatsCard 
            title="Win Rate" 
            value={`${winRate.toFixed(1)}%`} 
            icon={Activity} 
            subtext={`${closedTrades.length} executions`}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 flex-1 min-h-0">
        {/* MARKET WATCH - ADVANCED TABLE */}
        <div className="xl:col-span-2 glass-panel rounded-lg flex flex-col relative overflow-hidden">
           {/* Header & Tabs */}
           <div className="p-4 border-b border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-black/40">
               <div>
                  <h3 className="text-sm font-bold text-slate-200 uppercase tracking-widest mb-1 flex items-center gap-2">
                     Market Watch <span className="text-[9px] bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded animate-pulse">LIVE</span>
                  </h3>
               </div>
               
               <div className="flex gap-2">
                   <div className="relative group">
                       <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400" />
                       <input 
                          type="text" 
                          placeholder="SEARCH SYMBOL..." 
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="bg-black/40 border border-white/10 rounded-sm py-1.5 pl-8 pr-3 text-[10px] text-slate-200 w-24 focus:w-40 transition-all outline-none focus:border-blue-500/50 font-mono placeholder:text-slate-600 uppercase"
                       />
                   </div>
                   <div className="flex gap-1 bg-black/40 p-1 rounded-sm border border-white/5 overflow-x-auto custom-scrollbar">
                      {CATEGORY_TABS.map(tab => (
                          <button 
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-3 py-1 rounded-[2px] text-[10px] font-bold uppercase tracking-wide transition-all whitespace-nowrap ${
                                activeTab === tab.id 
                                ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' 
                                : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
                            }`}
                          >
                              {tab.label}
                          </button>
                      ))}
                   </div>
               </div>
           </div>
           
           {/* Table Header */}
           <div className="grid grid-cols-1 flex-1 overflow-hidden bg-black/20">
               <div className="overflow-y-auto custom-scrollbar h-full">
                   <table className="w-full text-left border-collapse">
                       <thead className="bg-white/5 text-[10px] uppercase text-slate-500 font-bold sticky top-0 z-10 backdrop-blur-md">
                           <tr>
                               <th className="p-2 py-3 border-b border-white/5">Symbol</th>
                               <th className="p-2 py-3 border-b border-white/5 text-right">Last</th>
                               <th className="p-2 py-3 border-b border-white/5 text-right hidden sm:table-cell">Bid</th>
                               <th className="p-2 py-3 border-b border-white/5 text-right hidden sm:table-cell">Ask</th>
                               <th className="p-2 py-3 border-b border-white/5 text-right hidden md:table-cell">Spread</th>
                               <th className="p-2 py-3 border-b border-white/5 text-right">Chg%</th>
                               <th className="p-2 py-3 border-b border-white/5 text-right hidden lg:table-cell">High</th>
                               <th className="p-2 py-3 border-b border-white/5 text-right hidden lg:table-cell">Low</th>
                               <th className="p-2 py-3 border-b border-white/5 text-right hidden xl:table-cell">Vol</th>
                           </tr>
                       </thead>
                       <tbody className="divide-y divide-white/5">
                            {displayedAssets.length === 0 && (
                                <tr>
                                    <td colSpan={9} className="text-center py-10 text-slate-600 text-xs">NO ASSETS FOUND</td>
                                </tr>
                            )}
                            {displayedAssets.map(sym => (
                                <MarketRow 
                                    key={sym} 
                                    symbol={sym} 
                                    data={marketDetails[sym]} 
                                    isActive={activeSymbol === sym}
                                    onSelect={() => {
                                        onSelectSymbol(sym);
                                        onNavigate('TERMINAL');
                                    }}
                                />
                            ))}
                       </tbody>
                   </table>
               </div>
           </div>
           
           <div className="p-2 bg-black/40 border-t border-white/5 text-[9px] text-slate-600 flex justify-between uppercase">
               <span>Feeds: Binance Direct Stream</span>
               <span>Synced: {new Date().toLocaleTimeString()}</span>
           </div>
        </div>

        {/* Recent Activity Mini */}
        <div className="glass-panel rounded-lg flex flex-col overflow-hidden h-[500px] xl:h-auto">
            <TradeLog trades={trades} />
        </div>
      </div>
    </div>
  );
};

export default DashboardView;
