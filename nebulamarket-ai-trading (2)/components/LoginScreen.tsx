
import React, { useState } from 'react';
import { LayoutDashboard, ArrowRight, ShieldCheck, Terminal, Mail } from 'lucide-react';

interface LoginScreenProps {
  onLogin: (email: string) => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
        setError('Please enter a valid email address');
        return;
    }
    
    setIsLoading(true);
    setError('');

    // Simulate System Connection Delay
    setTimeout(() => {
       onLogin(email);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans flex items-center justify-center relative overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-black to-black"></div>
        <div className="scanline absolute inset-0 pointer-events-none opacity-5"></div>
        
        <div className="relative z-10 w-full max-w-md p-8">
            <div className="flex flex-col items-center mb-10">
                <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mb-4 border border-blue-500/20 shadow-[0_0_30px_rgba(59,130,246,0.3)] animate-pulse-soft">
                    <LayoutDashboard size={32} className="text-blue-400" />
                </div>
                <h1 className="text-3xl font-bold tracking-tight font-mono mb-2">NEBULA<span className="text-blue-500">MARKET</span></h1>
                <p className="text-slate-500 text-sm">Autonomous AI Trading Interface</p>
            </div>

            <div className="glass-panel p-8 rounded-xl border-white/10 shadow-2xl backdrop-blur-xl bg-black/40 relative overflow-hidden">
                <form onSubmit={handleLoginSubmit} className="space-y-6 animate-fade-in">
                    <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                            <Mail size={12} /> Operator Identity
                        </label>
                        <input 
                            type="email" 
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@organization.com"
                            className="w-full bg-black/50 border border-white/10 rounded-lg py-3 pl-4 pr-4 text-slate-200 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all font-mono text-sm placeholder:text-slate-700"
                            autoFocus
                        />
                    </div>

                    {error && <p className="text-rose-400 text-xs text-center font-mono">{error}</p>}

                    <button 
                        type="submit" 
                        disabled={isLoading}
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-lg transition-all shadow-[0_0_20px_rgba(37,99,235,0.2)] hover:shadow-[0_0_30px_rgba(37,99,235,0.4)] flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isLoading ? (
                            <span className="animate-pulse">INITIALIZING UPLINK...</span>
                        ) : (
                            <>
                                ACCESS TERMINAL <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                            </>
                        )}
                    </button>
                </form>
                
                <div className="relative flex py-2 items-center mt-6">
                    <div className="flex-grow border-t border-white/10"></div>
                    <span className="flex-shrink-0 mx-4 text-slate-600 text-[10px] uppercase tracking-widest">System Secured</span>
                    <div className="flex-grow border-t border-white/10"></div>
                </div>

                <div className="flex justify-center gap-4 text-slate-500">
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
                        <ShieldCheck size={12} className="text-emerald-500" />
                        <span>256-BIT ENCRYPTION</span>
                    </div>
                        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
                        <Terminal size={12} className="text-blue-500" />
                        <span>NEBULA-ID</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
};

export default LoginScreen;
