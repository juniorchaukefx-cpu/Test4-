import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MessageSquare, X, Send, Sparkles, Brain, Bot, HelpCircle, Mic, MicOff, Volume2, Loader2 } from "lucide-react";
import { GoogleGenAI, Modality } from "@google/genai";
import { cn } from "../lib/utils";

interface Message {
  role: "user" | "model";
  text: string;
}

export const AICoach: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "model", text: "Welcome to ATLASQUANT.AI. I am your Neural Trading Coach. How can I assist your market analysis today?" }
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const liveSessionRef = useRef<any>(null);
  const audioQueueRef = useRef<Float32Array[]>([]);
  const isPlayingRef = useRef(false);

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", text: userMessage }]);
    setIsTyping(true);

    try {
      const chatHistory = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [...chatHistory, { role: "user", parts: [{ text: userMessage }] }],
        config: {
          systemInstruction: "You are the AI Coach for ATLASQUANT.AI. You help users understand forex trading, technical analysis, and how to use the terminal features (like the AI Scanner and MetaTrader linking). You now specialize in high-probability setup strategies including 'Liquidity Sweep' (Stop Hunts) and 'Break and Retest' analysis. You are professional, knowledgeable, and futuristic. Keep responses concise and insightful. Use trading terminology correctly.",
          temperature: 0.7,
        }
      });

      const aiText = response.text || "I am currently processing market data. Please try again in a moment.";
      setMessages(prev => [...prev, { role: "model", text: aiText }]);
    } catch (error) {
      console.error("AI Coach Error:", error);
      setMessages(prev => [...prev, { role: "model", text: "Engine interference detected. Please re-engage." }]);
    } finally {
      setIsTyping(false);
    }
  };

  const floatTo16BitPCM = (input: Float32Array) => {
    const output = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      output[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    return output.buffer;
  };

  const processAudioQueue = async () => {
    if (isPlayingRef.current || audioQueueRef.current.length === 0) return;
    if (!audioContextRef.current) return;

    isPlayingRef.current = true;
    while (audioQueueRef.current.length > 0) {
      const chunk = audioQueueRef.current.shift()!;
      const audioBuffer = audioContextRef.current.createBuffer(1, chunk.length, 24000); // Live API usually 24kHz output
      audioBuffer.getChannelData(0).set(chunk);
      
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      
      const duration = audioBuffer.duration;
      source.start();
      await new Promise(resolve => setTimeout(resolve, duration * 1000));
    }
    isPlayingRef.current = false;
  };

  const startLiveMode = async () => {
    try {
      setIsConnecting(true);
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext({ sampleRate: 16000 });
      }
      
      streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const sessionPromise = ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        callbacks: {
          onopen: () => {
            setIsConnecting(false);
            setIsLiveMode(true);
            setIsListening(true);
            
            // Setup recording
            const source = audioContextRef.current!.createMediaStreamSource(streamRef.current!);
            processorRef.current = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
            
            processorRef.current.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmData = floatTo16BitPCM(inputData);
              const base64Data = btoa(String.fromCharCode(...new Uint8Array(pcmData)));
              
              sessionPromise.then(session => {
                session.sendRealtimeInput({
                  audio: { data: base64Data, mimeType: "audio/pcm;rate=16000" }
                });
              });
            };
            
            source.connect(processorRef.current);
            processorRef.current.connect(audioContextRef.current!.destination);
          },
          onmessage: async (message: any) => {
            // Handle transcriptions (User input)
            if (message.serverContent?.inputAudioTranscription?.text) {
              const text = message.serverContent.inputAudioTranscription.text;
              console.log("User said:", text);
            }

            // Handle model output text/transcription
            const modelPart = message.serverContent?.modelTurn?.parts?.[0];
            if (modelPart?.text) {
              const text = modelPart.text;
              setMessages(prev => {
                const last = prev[prev.length - 1];
                if (last && last.role === "model") {
                   return [...prev.slice(0, -1), { ...last, text: last.text + text }];
                }
                return [...prev, { role: "model", text }];
              });
            }
            
            // Handle audio output
            const base64Audio = modelPart?.inlineData?.data;
            if (base64Audio) {
              const binary = atob(base64Audio);
              const bytes = new Int16Array(binary.length / 2);
              for (let i = 0; i < bytes.length; i++) {
                bytes[i] = binary.charCodeAt(i * 2) | (binary.charCodeAt(i * 2 + 1) << 8);
              }
              const float32 = new Float32Array(bytes.length);
              for (let i = 0; i < bytes.length; i++) {
                float32[i] = bytes[i] / 32768;
              }
              audioQueueRef.current.push(float32);
              processAudioQueue();
            }

            if (message.serverContent?.interrupted) {
              audioQueueRef.current = [];
              isPlayingRef.current = false;
              // Reset the audio context to stop current playback if possible
              if (audioContextRef.current?.state === 'running') {
                audioContextRef.current.suspend().then(() => audioContextRef.current?.resume());
              }
            }
          },
          onerror: (err) => {
            console.error("Live WebSocket Error:", err);
            // Handle specific network errors
            if (err.message?.includes("not found") || err.message?.includes("v1main")) {
               console.warn("Model name or API version mismatch.");
            }
            stopLiveMode();
          },
          onclose: () => stopLiveMode()
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } }
          },
          systemInstruction: "You are the AI Coach for ATLASQUANT.AI. You speak with traders in real-time. Be concise, futuristic, and helpful. Use trading terminology. You specialize in explaining Liquidity Sweeps and Break & Retest setups. Keep responses short for low latency conversation.",
          inputAudioTranscription: {},
          outputAudioTranscription: {}
        }
      });
      
      liveSessionRef.current = await sessionPromise;
    } catch (error) {
      console.error("Failed to initialize Live session:", error);
      setIsConnecting(false);
      alert("Voice link failed. Ensure microphone access and network stability.");
    }
  };

  const stopLiveMode = () => {
    processorRef.current?.disconnect();
    streamRef.current?.getTracks().forEach(t => t.stop());
    liveSessionRef.current?.close();
    
    setIsLiveMode(false);
    setIsListening(false);
    setIsConnecting(false);
    liveSessionRef.current = null;
  };

  return (
    <>
      {/* Floating Action Button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 w-16 h-16 rounded-full p-1 bg-gradient-to-br from-brand-red to-brand-dark-red shadow-neon-brand-strong border-2 border-white/20 group"
      >
        <div className="w-full h-full rounded-full overflow-hidden relative">
          <img 
            src="https://i.ibb.co/pvRKBGLP/IMG-20251116-WA0286.webp" 
            alt="AI Coach" 
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-brand-red/20 group-hover:bg-transparent transition-colors" />
        </div>
        <div className="absolute -top-2 -right-2 bg-brand-red text-white p-1 rounded-full border border-white/20">
          <Sparkles size={12} className="animate-pulse" />
        </div>
      </motion.button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9, transformOrigin: "bottom right" }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-24 right-6 z-50 w-[350px] md:w-[400px] h-[580px] bg-black/95 backdrop-blur-3xl border-2 border-brand-red/30 rounded-[2.5rem] shadow-[0_20px_80px_rgba(0,0,0,0.8)] flex flex-col overflow-hidden animate-glow"
          >
            {/* Header */}
            <div className="p-8 border-b border-white/10 bg-gradient-to-br from-brand-red/20 via-black to-black flex justify-between items-start">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-brand-red/20 rounded-2xl border border-brand-red/40 shadow-neon-brand animate-pulse">
                  <Brain size={24} className="text-brand-red brightness-150" />
                </div>
                <div>
                  <h3 className="text-sm font-display font-black text-white tracking-[0.3em] uppercase drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]">NEURAL COACH</h3>
                  <div className="flex items-center gap-2 pt-1.5">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full shadow-[0_0_10px_#22c55e]" />
                    <span className="text-[9px] font-mono text-brand-red font-black uppercase tracking-[0.2em] brightness-125">Core Online • 1.0.4</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-2.5 bg-white/5 hover:bg-brand-red/20 rounded-xl transition-all text-white/30 hover:text-brand-red border border-white/10 hover:border-brand-red/30"
              >
                <X size={20} />
              </button>
            </div>

            {/* Messages Area */}
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide"
            >
              {messages.map((m, i) => (
                <div 
                  key={i}
                  className={cn(
                    "flex flex-col max-w-[92%]",
                    m.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
                  )}
                >
                  <div className={cn(
                    "p-5 text-[12px] font-semibold leading-relaxed transition-all shadow-2xl",
                    m.role === "user" 
                      ? "bg-brand-red/90 text-white rounded-[1.5rem] rounded-tr-none border border-white/20 shadow-neon-brand brightness-110" 
                      : "bg-[#111111]/90 border border-brand-red/20 text-white/90 rounded-[1.5rem] rounded-tl-none"
                  )}>
                    {m.text}
                  </div>
                </div>
              ))}
              {isTyping && !isLiveMode && (
                <div className="flex flex-col items-start mr-auto max-w-[85%]">
                  <div className="bg-black/40 border border-brand-red/10 p-5 rounded-[1.5rem] rounded-tl-none shadow-xl">
                    <div className="flex gap-1.5">
                      <div className="w-2 h-2 bg-brand-red rounded-full animate-bounce shadow-neon-brand" />
                      <div className="w-2 h-2 bg-brand-red rounded-full animate-bounce [animation-delay:0.2s] shadow-neon-brand" />
                      <div className="w-2 h-2 bg-brand-red rounded-full animate-bounce [animation-delay:0.4s] shadow-neon-brand" />
                    </div>
                  </div>
                </div>
              )}
              {isLiveMode && (
                <div className="flex justify-center py-4">
                  <div className="flex items-center gap-4 bg-white/5 border border-white/10 px-6 py-3 rounded-full">
                    <div className="flex items-center gap-2">
                       <div className={cn(
                         "w-1 h-1 rounded-full bg-brand-red",
                         isListening && "animate-ping"
                       )} />
                       <span className="text-[10px] font-mono font-black text-brand-red uppercase tracking-widest">
                         {isListening ? "Neural Voice Active" : "Voice Standby"}
                       </span>
                    </div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map(i => (
                        <motion.div
                          key={i}
                          animate={{ height: isListening ? [4, 12, 4] : 4 }}
                          transition={{ 
                            duration: 0.8, 
                            repeat: Infinity, 
                            delay: i * 0.1,
                            ease: "easeInOut"
                          }}
                          className="w-1 bg-brand-red/50 rounded-full"
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="p-6 pt-2">
              <div className="flex gap-2">
                <button
                  onClick={isLiveMode ? stopLiveMode : startLiveMode}
                  disabled={isConnecting}
                  className={cn(
                    "p-5 rounded-2xl border transition-all flex items-center justify-center relative shadow-xl overflow-hidden",
                    isLiveMode 
                      ? "bg-brand-red border-brand-red text-white shadow-neon-brand-strong" 
                      : "bg-black border-white/10 text-white/30 hover:text-brand-red hover:border-brand-red/40"
                  )}
                >
                  {isConnecting ? (
                    <Loader2 size={24} className="animate-spin" />
                  ) : isLiveMode ? (
                    <MicOff size={24} className="brightness-125" />
                  ) : (
                    <Mic size={24} />
                  )}
                  {isLiveMode && (
                    <motion.div 
                      layoutId="mic-bg"
                      className="absolute inset-0 bg-white/20 animate-pulse" 
                    />
                  )}
                </button>
                
                <div className="flex-1 relative group">
                  <input
                    type="text"
                    value={input}
                    disabled={isLiveMode}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                    placeholder={isLiveMode ? "Neural Channel Active..." : "Send market query..."}
                    className={cn(
                      "w-full bg-black border-2 border-white/10 rounded-2xl px-6 py-5 pr-14 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-brand-red/40 transition-all shadow-inner",
                      isLiveMode && "opacity-30 cursor-not-allowed"
                    )}
                  />
                  <button 
                    onClick={handleSendMessage}
                    disabled={isTyping || !input.trim() || isLiveMode}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-2.5 bg-brand-red rounded-xl text-white hover:brightness-125 transition-all disabled:opacity-50 disabled:grayscale shadow-neon-brand"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-center gap-2 opacity-50">
                <HelpCircle size={10} className="text-brand-red" />
                <span className="text-[8px] font-mono font-bold uppercase tracking-[0.2em] text-neutral-200">Trading intelligence platform</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
