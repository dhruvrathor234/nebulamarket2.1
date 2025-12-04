
import React, { useEffect, useRef, memo } from 'react';
import { CalendarClock } from 'lucide-react';

const EconomicCalendarWidget: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.innerHTML = '';
      const script = document.createElement('script');
      script.src = "https://s3.tradingview.com/external-embedding/embed-widget-events.js";
      script.type = "text/javascript";
      script.async = true;
      script.innerHTML = JSON.stringify({
        "colorTheme": "dark",
        "isTransparent": false, // Set to false to ensure TradingView uses its dark background
        "width": "100%",
        "height": "100%",
        "locale": "en",
        "importanceFilter": "0,1",
        "currencyFilter": "USD,EUR,GBP,JPY",
        "hide_top_toolbar": true
      });
      containerRef.current.appendChild(script);
    }
  }, []);

  return (
    <div className="glass-panel rounded-lg shadow-lg h-[300px] flex flex-col overflow-hidden bg-black">
       <div className="px-4 py-3 border-b border-white/5 bg-black/40 flex items-center gap-2">
          <CalendarClock size={14} className="text-blue-400" />
          <h3 className="text-[11px] font-bold text-slate-300 uppercase tracking-widest">Global Economic Events</h3>
       </div>
       <div className="flex-1 w-full bg-black" ref={containerRef}>
          {/* Widget Container */}
       </div>
    </div>
  );
};

export default memo(EconomicCalendarWidget);
