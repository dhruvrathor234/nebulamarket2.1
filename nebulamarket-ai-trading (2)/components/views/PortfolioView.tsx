
import React, { useState } from 'react';
import { Trade, Symbol } from '../../types';
import { History, TrendingUp, X, Check, Pencil, AlertCircle } from 'lucide-react';

interface PortfolioViewProps {
  trades: Trade[];
  prices: Record<Symbol, number>;
  onCloseTrade: (tradeId: string) => void;
  onUpdateTrade: (tradeId: string, newSL: number, newTP: number) => void;
}

const PortfolioTradeRow: React.FC<{
    trade: Trade;
    currentPrice: number;
    onClose: () => void;
    onUpdate: (id: string, sl: number, tp: number) => void;
}> = ({ trade, currentPrice, onClose, onUpdate }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [sl, setSl] = useState(trade.stopLoss.toString());
    const [tp, setTp] = useState(trade.takeProfit?.toString() || '');

    const handleSave = () => {
        const numSL = parseFloat(sl);
        const numTP = parseFloat(tp);
        if (!isNaN(numSL) && !isNaN(numTP)) {
            onUpdate(trade.id, numSL, numTP);
            setIsEditing(false);
        }
    };

    const isProfit = (trade.pnl || 0) >= 0;

    return (
        <tr className="hover:bg-white/5 transition-colors group">
            <td className="p-3 text-slate-400">{new Date(trade.openTime).toLocaleString()}</td>
            <td className="p-3 font-bold text-white font-mono">{trade.symbol}</td>
            <td className={`p-3 font-bold ${trade.type === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}`}>{trade.type}</td>
            <td className="p-3 text-right text-slate-300 font-mono">{trade.lotSize}</td>
            <td className="p-3 text-right text-slate-300 font-mono">{trade.entryPrice.toFixed(2)}</td>
            <td className="p-3 text-right text-slate-200 font-mono">{currentPrice.toFixed(2)}</td>
            
            {/* Editable SL */}
            <td className="p-3 text-right font-mono text-slate-300">
                {isEditing ? (
                   <input 
                      value={sl} 
                      onChange={e => setSl(e.target.value)} 
                      className="w-20 bg-black/50 border border-rose-500/50 rounded px-1 py-0.5 text-right text-xs focus:outline-none focus:border-rose-400 text-rose-300" 
                   />
                ) : (
                    <span className="text-rose-400/80">{trade.stopLoss.toFixed(2)}</span>
                )}
            </td>

            {/* Editable TP */}
            <td className="p-3 text-right font-mono text-slate-300">
                {isEditing ? (
                   <input 
                      value={tp} 
                      onChange={e => setTp(e.target.value)} 
                      className="w-20 bg-black/50 border border-emerald-500/50 rounded px-1 py-0.5 text-right text-xs focus:outline-none focus:border-emerald-400 text-emerald-300" 
                   />
                ) : (
                    <span className="text-emerald-400/80">{trade.takeProfit?.toFixed(2) || '-'}</span>
                )}
            </td>

            <td className={`p-3 text-right font-bold font-mono ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                {isProfit ? '+' : ''}{(trade.pnl || 0).toFixed(2)}
            </td>
            
            {/* Actions */}
            <td className="p-3 text-right">
                <div className="flex justify-end gap-2 items-center">
                    {isEditing ? (
                        <>
                            <button onClick={handleSave} className="p-1.5 rounded hover:bg-emerald-500/20 text-emerald-400 transition-colors">
                                <Check size={14} />
                            </button>
                            <button onClick={() => setIsEditing(false)} className="p-1.5 rounded hover:bg-slate-700/50 text-slate-400 transition-colors">
                                <X size={14} />
                            </button>
                        </>
                    ) : (
                        <button onClick={() => setIsEditing(true)} className="p-1.5 rounded hover:bg-blue-500/20 text-slate-500 hover:text-blue-400 transition-colors opacity-0 group-hover:opacity-100">
                            <Pencil size={12} />
                        </button>
                    )}
                    
                    <button 
                        onClick={onClose} 
                        className="bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white px-2 py-1 rounded text-[9px] uppercase font-bold tracking-wide transition-all border border-rose-500/20 ml-2"
                    >
                        Close
                    </button>
                </div>
            </td>
        </tr>
    );
};

const PortfolioView: React.FC<PortfolioViewProps> = ({ trades, prices, onCloseTrade, onUpdateTrade }) => {
  const closedTrades = trades.filter(t => t.status === 'CLOSED').reverse();
  const openTrades = trades.filter(t => t.status === 'OPEN').reverse();

  // Calculate Totals
  const openPnL = openTrades.reduce((acc, t) => acc + (t.pnl || 0), 0);
  const closedPnL = closedTrades.reduce((acc, t) => acc + (t.pnl || 0), 0);

  return (
    <div className="p-6 h-full overflow-y-auto custom-scrollbar animate-fade-in space-y-8">
      
      {/* Header & Summary */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
           <div>
              <h1 className="text-2xl font-bold text-white tracking-tight mb-1">Portfolio Ledger</h1>
              <p className="text-slate-500 text-xs font-mono">Comprehensive record of all market executions.</p>
           </div>
           
           <div className="glass-panel px-5 py-3 rounded-lg flex items-center gap-6 border-white/10">
               <div className="flex flex-col items-end">
                  <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider mb-1">Total Realized PnL</span>
                  <span className={`text-lg font-mono font-bold leading-none ${closedPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {closedPnL >= 0 ? '+' : ''}{closedPnL.toFixed(2)} USD
                  </span>
               </div>
               <div className="w-px h-8 bg-white/10"></div>
               <div className="flex flex-col items-end">
                  <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider mb-1">Floating PnL</span>
                  <span className={`text-lg font-mono font-bold leading-none ${openPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {openPnL >= 0 ? '+' : ''}{openPnL.toFixed(2)} USD
                  </span>
               </div>
           </div>
      </div>

      {/* Open Positions Table */}
      <div className="glass-panel rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-white/5 bg-black/40 flex items-center justify-between">
              <div className="flex items-center gap-2">
                  <TrendingUp size={16} className="text-blue-400" />
                  <h3 className="text-xs font-bold text-slate-200 uppercase tracking-widest">Active Positions</h3>
              </div>
              <div className={`font-mono text-xs font-bold px-2 py-0.5 rounded bg-white/5 border border-white/5 shadow-inner ${openPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                 Net: {openPnL >= 0 ? '+' : ''}{openPnL.toFixed(2)}
              </div>
          </div>
          <div className="overflow-x-auto min-h-[150px]">
              <table className="w-full text-left text-xs font-mono">
                  <thead className="text-slate-500 bg-white/5">
                      <tr>
                          <th className="p-3 font-medium uppercase tracking-wider">Time</th>
                          <th className="p-3 font-medium uppercase tracking-wider">Symbol</th>
                          <th className="p-3 font-medium uppercase tracking-wider">Type</th>
                          <th className="p-3 font-medium uppercase tracking-wider text-right">Size</th>
                          <th className="p-3 font-medium uppercase tracking-wider text-right">Entry</th>
                          <th className="p-3 font-medium uppercase tracking-wider text-right">Current</th>
                          <th className="p-3 font-medium uppercase tracking-wider text-right">S/L</th>
                          <th className="p-3 font-medium uppercase tracking-wider text-right">T/P</th>
                          <th className="p-3 font-medium uppercase tracking-wider text-right">PnL (USD)</th>
                          <th className="p-3 font-medium uppercase tracking-wider text-right">Actions</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                      {openTrades.length === 0 ? (
                          <tr><td colSpan={10} className="p-8 text-center text-slate-600"><div className="flex flex-col items-center gap-2"><AlertCircle className="opacity-50"/> <span>No active positions</span></div></td></tr>
                      ) : (
                          openTrades.map(trade => (
                              <PortfolioTradeRow 
                                key={trade.id} 
                                trade={trade} 
                                currentPrice={prices[trade.symbol] || trade.entryPrice}
                                onClose={() => onCloseTrade(trade.id)}
                                onUpdate={onUpdateTrade}
                              />
                          ))
                      )}
                  </tbody>
              </table>
          </div>
      </div>

      {/* History Table */}
      <div className="glass-panel rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-white/5 bg-black/40 flex items-center justify-between">
              <div className="flex items-center gap-2">
                  <History size={16} className="text-purple-400" />
                  <h3 className="text-xs font-bold text-slate-200 uppercase tracking-widest">Execution History</h3>
              </div>
              <div className={`font-mono text-xs font-bold px-2 py-0.5 rounded bg-white/5 border border-white/5 shadow-inner ${closedPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                 Net: {closedPnL >= 0 ? '+' : ''}{closedPnL.toFixed(2)}
              </div>
          </div>
          <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                  <thead className="text-slate-500 bg-white/5">
                      <tr>
                          <th className="p-3 font-medium uppercase tracking-wider">Close Time</th>
                          <th className="p-3 font-medium uppercase tracking-wider">Symbol</th>
                          <th className="p-3 font-medium uppercase tracking-wider">Type</th>
                          <th className="p-3 font-medium uppercase tracking-wider text-right">Size</th>
                          <th className="p-3 font-medium uppercase tracking-wider text-right">Entry</th>
                          <th className="p-3 font-medium uppercase tracking-wider text-right">Close</th>
                          <th className="p-3 font-medium uppercase tracking-wider text-right">PnL (USD)</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                      {closedTrades.length === 0 ? (
                          <tr><td colSpan={7} className="p-8 text-center text-slate-600">No historical data</td></tr>
                      ) : (
                          closedTrades.map(trade => (
                              <tr key={trade.id} className="hover:bg-white/5 transition-colors">
                                  <td className="p-3 text-slate-400">{new Date(trade.closeTime || 0).toLocaleString()}</td>
                                  <td className="p-3 font-bold text-white">{trade.symbol}</td>
                                  <td className={`p-3 font-bold ${trade.type === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}`}>{trade.type}</td>
                                  <td className="p-3 text-right text-slate-300">{trade.lotSize}</td>
                                  <td className="p-3 text-right text-slate-300">{trade.entryPrice.toFixed(2)}</td>
                                  <td className="p-3 text-right text-slate-300">{trade.closePrice?.toFixed(2)}</td>
                                  <td className={`p-3 text-right font-bold ${(trade.pnl || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                      {(trade.pnl || 0) >= 0 ? '+' : ''}{(trade.pnl || 0).toFixed(2)}
                                  </td>
                              </tr>
                          ))
                      )}
                  </tbody>
              </table>
          </div>
      </div>
    </div>
  );
};

export default PortfolioView;
