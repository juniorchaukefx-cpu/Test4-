import React from "react";
import { motion } from "motion/react";

export const AIAvatar: React.FC = () => {
  return (
    <motion.div 
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="relative w-full aspect-[4/5] bg-black rounded-[3rem] overflow-hidden border-2 border-brand-red/40 shadow-[0_0_50px_rgba(255,0,0,0.15)] group transition-all duration-700"
    >
      {/* Immersive Background */}
      <img 
        src="https://i.ibb.co/pvRKBGLP/IMG-20251116-WA0286.webp" 
        alt="AI Background" 
        className="absolute inset-0 w-full h-full object-cover opacity-40 blur-2xl scale-150 brightness-150 group-hover:opacity-60 transition-all duration-1000"
        referrerPolicy="no-referrer"
      />
      
      {/* Main AI Entity */}
      <div className="absolute inset-4 rounded-[2.5rem] overflow-hidden border border-brand-red/30 shadow-inner group-hover:border-brand-red/50 transition-all duration-700 bg-black/40">
        <img 
          src="https://i.ibb.co/pvRKBGLP/IMG-20251116-WA0286.webp" 
          alt="ARTIFICIAL INTELLIGENCE AI" 
          className="w-full h-full object-cover brightness-110 contrast-125 motion-safe:animate-[pulse_6s_ease-in-out_infinite]"
          referrerPolicy="no-referrer"
        />
        
        {/* Overlay Text */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent flex flex-col justify-end p-8 pb-12">
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <h2 className="text-xl md:text-2xl font-display font-black tracking-[0.3em] text-white text-center mb-1 drop-shadow-[0_0_10px_rgba(255,0,0,0.5)]">
              ARTIFICIAL INTELLIGENCE AI
            </h2>
            <p className="text-[10px] md:text-xs text-brand-red font-mono tracking-[0.4em] uppercase text-center opacity-80 font-bold brightness-125">
              Junior Chauke_Fx
            </p>
          </motion.div>
        </div>
      </div>

      {/* Futuristic Frame Accents */}
      <div className="absolute top-10 left-10 w-6 h-6 border-t-2 border-l-2 border-brand-red/50 group-hover:scale-110 transition-transform" />
      <div className="absolute top-10 right-10 w-6 h-6 border-t-2 border-r-2 border-brand-red/50 group-hover:scale-110 transition-transform" />
      <div className="absolute bottom-10 left-10 w-6 h-6 border-b-2 border-l-2 border-brand-red/50 group-hover:scale-110 transition-transform" />
      <div className="absolute bottom-10 right-10 w-6 h-6 border-b-2 border-r-2 border-brand-red/50 group-hover:scale-110 transition-transform" />
      
      {/* Scanning Line Effect */}
      <motion.div 
        animate={{ top: ["0%", "100%", "0%"] }}
        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
        className="absolute inset-x-0 h-px bg-brand-red/40 shadow-[0_0_15px_#ff0000] z-10 pointer-events-none"
      />
    </motion.div>
  );
};
