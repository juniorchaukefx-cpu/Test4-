import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Home, Settings, BarChart2, User, Palette, Zap, X } from "lucide-react";
import { cn } from "../lib/utils";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onThemeChange?: (color: string) => void;
  onNavigate?: (view: any) => void;
  activeView: string;
  themeColor?: string;
}

const themeColors = [
  { name: "red", hex: "#ff0000", glow: "rgba(255, 0, 0, 0.5)" },
  { name: "blue", hex: "#1d4ed8", glow: "rgba(29, 78, 216, 0.5)" },
  { name: "teal", hex: "#0d9488", glow: "rgba(13, 148, 136, 0.5)" },
  { name: "purple", hex: "#7e22ce", glow: "rgba(126, 34, 206, 0.5)" },
  { name: "yellow", hex: "#eab308", glow: "rgba(234, 179, 8, 0.5)" },
  { name: "orange", hex: "#ea580c", glow: "rgba(234, 88, 12, 0.5)" },
  { name: "white", hex: "#ffffff", glow: "rgba(255, 255, 255, 0.5)" },
  { name: "cyan", hex: "#06b6d4", glow: "rgba(6, 182, 212, 0.5)" },
];

export const Sidebar: React.FC<SidebarProps> = ({ 
  isOpen, 
  onClose, 
  onThemeChange, 
  onNavigate, 
  activeView,
  themeColor
}) => {
  const menuItems = [
    { id: "home", label: "Home", icon: Home },
    { id: "metatrader", label: "Metatrader", icon: BarChart2 },
    { id: "execution", label: "Auto Execution", icon: Zap },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
          />
          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed left-0 top-0 h-full w-80 bg-black/95 backdrop-blur-2xl border-r border-brand-red/30 z-[101] flex flex-col p-8 overflow-y-auto shadow-[10px_0_40px_rgba(0,0,0,0.8)]"
          >
            <div className="flex justify-end mb-4">
              <button onClick={onClose} className="p-2.5 bg-white/5 hover:bg-brand-red/20 rounded-full text-white/50 hover:text-brand-red transition-all border border-white/5 hover:border-brand-red/30">
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="flex flex-col items-center mb-12">
              <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-brand-red p-1 mb-6 shadow-neon-brand animate-glow">
                <img 
                  src="https://i.ibb.co/pvRKBGLP/IMG-20251116-WA0286.webp" 
                  alt="Avatar" 
                  className="w-full h-full object-cover rounded-full brightness-110"
                />
              </div>
              <h1 className="text-xl font-display font-black tracking-[0.2em] text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">ATLASQUANT.AI</h1>
              <p className="text-[10px] font-mono text-neutral-500 uppercase tracking-[0.4em] mt-1">Neural Core Engaged</p>
            </div>

            <div className="mb-12 bg-white/5 p-6 rounded-3xl border border-white/5">
              <p className="text-[9px] font-black text-white/40 uppercase tracking-[0.3em] mb-4 text-center">Interface Theme</p>
              <div className="grid grid-cols-4 gap-4">
                {themeColors.map((t) => (
                  <div key={t.name} className="flex flex-col items-center">
                    <button
                      onClick={() => onThemeChange?.(t.name)}
                      className={cn(
                        "w-9 h-9 rounded-full border-2 transition-all hover:scale-110",
                        themeColor === t.name ? "border-white shadow-[0_0_15px_rgba(255,255,255,0.5)] scale-110" : "border-transparent"
                      )}
                      style={{ backgroundColor: t.hex, boxShadow: `0 0 12px ${t.glow}` }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <nav className="space-y-3 border-t border-white/5 pt-8">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate?.(item.id);
                    onClose();
                  }}
                  className={cn(
                    "w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all duration-300 group relative backdrop-blur-md border",
                    activeView === item.id 
                      ? "text-white bg-brand-red/20 border-brand-red/40 shadow-[0_0_20px_rgba(255,0,0,0.2)]" 
                      : "text-white/40 border-transparent hover:text-white hover:bg-white/5 hover:border-white/10"
                  )}
                >
                  <item.icon className={cn("h-5 w-5 transition-transform group-hover:scale-110", activeView === item.id ? "text-brand-red brightness-150" : "")} />
                  <span className="text-sm font-display font-black uppercase tracking-[0.2em]">{item.label}</span>
                  {activeView === item.id && (
                    <motion.div 
                      layoutId="activeTab"
                      className="absolute left-0 w-1 h-6 bg-brand-red rounded-r shadow-neon-brand" 
                    />
                  )}
                </button>
              ))}
            </nav>

            <div className="mt-auto">
              <p className="text-center text-[10px] text-neutral-700 font-mono uppercase tracking-[0.2em]">
                ATLASQUANT.AI • NEURAL CORE
              </p>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
