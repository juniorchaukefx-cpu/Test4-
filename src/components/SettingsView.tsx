import React, { useState } from "react";
import { ThunderstormBackground } from "./ThunderstormBackground";
import { requestNotificationPermission } from "../lib/firebase";

interface SettingsViewProps {
  intensity: "low" | "medium" | "high";
  onIntensityChange: (i: "low" | "medium" | "high") => void;
  bgEnabled: boolean;
  onBgToggle: (e: boolean) => void;
  videoBg: string;
  onVideoBgChange: (v: string) => void;
  authStatus: "connecting" | "local" | "secure";
  onRefreshAuth?: () => void;
  onSaveToken?: (token: string) => void;
  overlayOpacity: number;
  onOverlayOpacityChange: (o: number) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  intensity,
  onIntensityChange,
  bgEnabled,
  onBgToggle,
  videoBg,
  onVideoBgChange,
  authStatus,
  onRefreshAuth,
  onSaveToken,
  overlayOpacity,
  onOverlayOpacityChange
}) => {
  const [vapidKey, setVapidKey] = useState("BAqkxch9Bd-IQgYJJInv_nh4WYBNP6h6bLHHNvjE6ds4NBnfgxT3j1YCc3OT65_unlF7jJvR3HLhJMRE_aGUq-k");
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [fcmLoading, setFcmLoading] = useState(false);

  const handleRequestNotifications = async () => {
    if (!vapidKey) {
      alert("Please provide your Web Push VAPID key from the Firebase Console.");
      return;
    }
    setFcmLoading(true);
    try {
      if (window.Notification && Notification.permission === 'denied') {
        alert("Notification permission matches 'denied'. Please go to your browser's site settings to reset permissions, or try opening the app in a new tab.");
        return;
      }
      
      const token = await requestNotificationPermission(vapidKey);
      if (token) {
        setFcmToken(token);
        console.log("Token generated:", token);
        if (onSaveToken) onSaveToken(token);
      }
    } catch (err: any) {
      if (err.message.includes("Permission not granted")) {
        alert("Warning: Permission was not granted. Browsers often block notification requests in iframes. Try clicking the 'Open in New Tab' icon at the top right of the terminal.");
      } else {
        alert("Failed to get token: " + err.message);
      }
    } finally {
      setFcmLoading(false);
    }
  };

  const videoOptions = [
    "None", "Video 1", "Video 2", "Video 3", "Video 4", "Video 5", "Video 6", "Video 7", "Custom Video"
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-12 py-8">
      <div>
        <h2 className="text-3xl font-display font-black tracking-tighter mb-2 text-white">SETTINGS</h2>
        <p className="text-white/50 text-sm">Configure your premium trading terminal environment.</p>
      </div>

      <section className="space-y-6">
        <h3 className="text-[10px] font-display font-black uppercase tracking-[0.4em] text-brand-red brightness-125 neon-text-red">Appearance Engine</h3>
        
        <div className="bg-[#0f0f0f]/90 backdrop-blur-3xl border border-brand-red/25 rounded-[2rem] p-8 space-y-10 shadow-[0_0_30px_rgba(255,0,0,0.1)]">
          {/* Storm Intensity */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <label className="text-[11px] font-display font-black uppercase tracking-widest text-white/90">Storm Intensity</label>
              <span className="text-[10px] font-mono text-brand-red uppercase px-3 py-1 bg-brand-red/10 rounded-full border border-brand-red/30 shadow-[0_0_10px_rgba(255,0,0,0.2)]">
                {intensity}
              </span>
            </div>
            <div className="flex gap-3">
              {(["low", "medium", "high"] as const).map((opt) => (
                <button
                  key={opt}
                  onClick={() => onIntensityChange(opt)}
                  className={`flex-1 py-4 rounded-xl border transition-all duration-300 font-display font-black text-[10px] uppercase tracking-[0.2em] ${
                    intensity === opt 
                      ? "bg-brand-red border-brand-red shadow-neon-brand text-white brightness-110" 
                      : "bg-white/5 border-white/10 text-white/30 hover:border-white/30 hover:text-white"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Illumination Adjustment */}
          <div className="space-y-4 pt-8 border-t border-white/5">
            <div className="flex justify-between items-center">
              <label className="text-[11px] font-display font-black uppercase tracking-widest text-white/90">Terminal Brightness</label>
              <span className="text-[10px] font-mono text-brand-red uppercase px-3 py-1 bg-brand-red/10 rounded-full border border-brand-red/30 shadow-[0_0_10px_rgba(255,0,0,0.2)]">
                {Math.round((1 - overlayOpacity) * 100)}%
              </span>
            </div>
            <div className="relative pt-2">
              <input 
                type="range" 
                min="0" 
                max="90" 
                step="1"
                value={Math.round((1 - overlayOpacity) * 100)}
                onChange={(e) => onOverlayOpacityChange(1 - (parseInt(e.target.value) / 100))}
                className="w-full h-2 bg-white/5 rounded-full appearance-none cursor-pointer accent-brand-red shadow-inner"
              />
              <div className="flex justify-between mt-3">
                <span className="text-[9px] text-white/20 font-mono uppercase tracking-[0.2em]">Absence</span>
                <span className="text-[9px] text-white/20 font-mono uppercase tracking-[0.2em]">Radiance</span>
              </div>
            </div>
          </div>

          {/* Toggle Animation */}
          <div className="flex justify-between items-center pt-8 border-t border-white/5">
            <div>
              <p className="text-[11px] font-display font-black uppercase tracking-widest text-white/90">Enable Storm Engine</p>
              <p className="text-[10px] text-white/40 mt-1 uppercase tracking-wider">Atmospheric Neural Effects</p>
            </div>
            <button 
              onClick={() => onBgToggle(!bgEnabled)}
              className={`w-14 h-7 rounded-full transition-all relative border-2 p-1 ${bgEnabled ? "bg-brand-red/20 border-brand-red/40 shadow-neon-brand" : "bg-white/5 border-white/10"}`}
            >
              <div className={`absolute top-1 w-4 h-4 rounded-full transition-all shadow-lg ${bgEnabled ? "left-8 bg-brand-red shadow-[0_0_10px_rgba(255,0,0,0.8)]" : "left-1 bg-white/20"}`} />
            </button>
          </div>

          {/* Video Background */}
          <div className="space-y-4 pt-8 border-t border-white/5">
            <div>
              <p className="text-[11px] font-display font-black uppercase tracking-widest text-white/90">Atmosphere Filter</p>
              <p className="text-[10px] text-white/40 mt-1 uppercase tracking-wider">Ambient Visual Loops</p>
            </div>
            <div className="relative">
              <select 
                value={videoBg}
                onChange={(e) => onVideoBgChange(e.target.value)}
                className="w-full bg-black border-2 border-white/10 rounded-2xl px-6 py-4 text-xs font-display font-black text-white/70 uppercase tracking-widest outline-none focus:border-brand-red/50 transition-all appearance-none cursor-pointer"
              >
                {videoOptions.map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
              <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none text-white/20">▼</div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <h3 className="text-xs font-display font-bold uppercase tracking-[0.3em] text-blue-500">Cloud Messaging (FCM)</h3>
        <div className="cyber-card p-6 space-y-4 border-blue-500/20 bg-blue-500/5">
          <div>
            <p className="text-sm font-medium">Push Notification Config</p>
            <p className="text-[10px] text-neutral-500 mb-4">Enable browser notifications for real-time trade signals.</p>
          </div>
          
          <div className="space-y-3">
            <label className="text-[10px] uppercase font-bold text-neutral-400">VAPID Key</label>
            <input 
              type="text" 
              placeholder="Paste your Web Push Key..."
              value={vapidKey}
              onChange={(e) => setVapidKey(e.target.value)}
              className="w-full bg-neutral-900 border border-white/10 rounded-xl px-4 py-3 text-sm text-neutral-300 outline-none focus:border-blue-500 transition-colors"
            />
            <p className="text-[9px] text-neutral-600">Found in Firebase Console &gt; Project Settings &gt; Cloud Messaging.</p>
          </div>

          <button 
            onClick={handleRequestNotifications}
            disabled={fcmLoading || !!fcmToken}
            className={`w-full py-4 font-display font-black text-sm rounded-xl transition-all ${
              fcmToken 
                ? "bg-green-500/20 border border-green-500/50 text-green-500" 
                : "bg-blue-600 hover:bg-blue-700 text-white shadow-[0_0_20px_rgba(37,99,235,0.2)]"
            }`}
          >
            {fcmLoading ? "GENERATING TOKEN..." : fcmToken ? "NOTIFICATIONS ENABLED" : "REQUEST PERMISSION"}
          </button>

          {fcmToken && (
            <div className="mt-4 p-3 bg-black/40 rounded-lg border border-white/5">
              <span className="block text-[8px] text-neutral-500 uppercase mb-1">Registration Token</span>
              <code className="text-[9px] text-blue-400 break-all">{fcmToken}</code>
            </div>
          )}
        </div>
      </section>

      {authStatus !== "secure" && (
        <section className="space-y-6">
          <h3 className="text-xs font-display font-bold uppercase tracking-[0.3em] text-yellow-500">Cloud Sync Alert</h3>
          <div className="cyber-card p-6 border-yellow-500/20 bg-yellow-500/5">
            <p className="text-sm font-bold text-yellow-500 mb-2">Anonymous Authentication Required</p>
            <p className="text-xs text-neutral-400 mb-4 leading-relaxed">
              To enable cloud backups and cross-device syncing, you must enable Anonymous Auth in your Firebase Console.
            </p>
            <ol className="text-[11px] text-neutral-500 space-y-2 list-decimal list-inside mb-6">
              <li>Open <a href="https://console.firebase.google.com/" target="_blank" className="text-brand-red hover:underline">Firebase Console</a></li>
              <li>Go to **Authentication** &gt; **Sign-in method**</li>
              <li>Click **Add new provider** &gt; **Anonymous**</li>
              <li>Toggle **Enable** and click **Save**</li>
            </ol>
            <button 
              onClick={onRefreshAuth}
              disabled={authStatus === "connecting"}
              className="w-full py-4 bg-yellow-500 hover:bg-yellow-600 text-black font-display font-black text-sm rounded-xl transition-all shadow-[0_0_20px_rgba(234,179,8,0.2)] disabled:opacity-50"
            >
              {authStatus === "connecting" ? "LINKING..." : "ESTABLISH CLOUD LINK"}
            </button>
          </div>
        </section>
      )}
      
      <p className="text-center text-[10px] text-neutral-700 font-mono uppercase tracking-[0.2em]">
        FX Signals Pro Terminal v2.4.0
      </p>
    </div>
  );
};
