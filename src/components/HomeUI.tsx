import React from "react";
import { LineChart, Circle, Info, Plus } from "lucide-react";
import { cn } from "../lib/utils";

interface ControlPanelProps {
  onPairsClick?: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({ onPairsClick }) => {
  return (
    <div className="w-full max-w-lg mx-auto bg-black border-2 border-brand-red/40 rounded-[2rem] p-4 mb-10 backdrop-blur-3xl shadow-[0_0_30px_rgba(255,0,0,0.15)] animate-glow">
      <div className="grid grid-cols-3 items-center">
        {/* Pairs */}
        <button
          onClick={onPairsClick}
          className="flex flex-col items-center gap-2 group active:scale-95 transition-all text-white/70 hover:text-white"
        >
          <div className="p-3 rounded-full bg-white/5 border border-white/10 group-hover:bg-brand-red/20 group-hover:border-brand-red/50 transition-all shadow-lg">
            <LineChart className="h-5 w-5 transition-colors" strokeWidth={1.5} />
          </div>
          <span className="text-[10px] font-display font-black tracking-widest uppercase">PAIRS</span>
        </button>

        {/* Stop (Main Action) */}
        <button
          className="flex flex-col items-center gap-2 -translate-y-4 group active:scale-90 transition-all"
        >
          <div className="relative w-16 h-16 flex items-center justify-center">
            <div className="absolute inset-[-4px] bg-brand-red/10 rounded-full blur-md group-hover:bg-brand-red/20 transition-all" />
            <div className="absolute inset-0 bg-brand-red/20 rounded-full animate-ping" style={{ backgroundColor: 'var(--brand-glow)' }} />
            <div className="relative w-full h-full rounded-full bg-black border-2 border-brand-red flex items-center justify-center shadow-neon-brand-strong brightness-110">
              <Circle className="h-6 w-6 text-brand-red fill-current brightness-150" />
            </div>
          </div>
          <span className="text-[10px] font-display font-black tracking-[0.25em] text-brand-red uppercase brightness-150 drop-shadow-[0_0_5px_rgba(255,0,0,0.5)]">STOP</span>
        </button>

        {/* Info */}
        <button
          className="flex flex-col items-center gap-2 group active:scale-95 transition-all text-white/70 hover:text-white"
        >
          <div className="p-3 rounded-full bg-white/5 border border-white/10 group-hover:bg-brand-red/20 group-hover:border-brand-red/50 transition-all shadow-lg">
            <Info className="h-5 w-5 transition-colors" strokeWidth={1.5} />
          </div>
          <span className="text-[10px] font-display font-black tracking-widest uppercase">INFO</span>
        </button>
      </div>
    </div>
  );
};

export const RobotList: React.FC = () => {
  return (
    <div className="w-full max-w-lg mx-auto space-y-6 px-2">
      <h3 className="text-[11px] font-display font-black uppercase tracking-[0.3em] text-white mb-4 opacity-100 italic">Robot List</h3>
      
      <div className="bg-black/80 border-2 border-white/10 rounded-[1.5rem] p-4 flex items-center gap-4 cursor-pointer hover:border-brand-red/60 transition-all group shadow-2xl backdrop-blur-3xl">
        <div className="w-12 h-12 rounded-full overflow-hidden border border-brand-red p-0.5 shadow-neon-brand group-hover:shadow-neon-brand-strong transition-all">
          <img 
            src="https://i.ibb.co/pvRKBGLP/IMG-20251116-WA0286.webp" 
            alt="Robot Icon" 
            className="w-full h-full object-cover rounded-full group-hover:scale-105 transition-transform"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="flex-1">
          <h4 className="text-xs font-display font-black text-white/90 group-hover:text-white tracking-widest uppercase transition-colors">ARTIFICIAL INTELLIGENCE AI</h4>
          <p className="text-[10px] font-mono text-white/50 group-hover:text-brand-red brightness-125 uppercase mt-0.5 tracking-wider font-bold transition-colors">Active • High Frequency</p>
        </div>
      </div>

      <button className="w-full border-2 border-dashed border-white/10 rounded-[1.5rem] p-4 flex items-center justify-center gap-3 hover:border-brand-red/40 hover:bg-brand-red/5 transition-all active:scale-[0.98] group bg-white/5">
        <Plus className="h-4 w-4 text-white/40 group-hover:text-brand-red brightness-125 transition-colors" />
        <span className="text-[10px] font-display font-black text-white/40 group-hover:text-white tracking-[0.4em] uppercase transition-colors">CONNECT NEW ROBOT</span>
      </button>
    </div>
  );
};
