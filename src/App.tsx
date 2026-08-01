/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { onAuthStateChanged, User, signInAnonymously } from "firebase/auth";
import { auth } from "./lib/firebase";
import { LicenseGate } from "./components/LicenseGate";
import { Dashboard } from "./components/Dashboard";

export default function App() {
  const [isLicenseVerified, setIsLicenseVerified] = useState(() => {
    return localStorage.getItem("license_verified") === "true";
  });
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authStatus, setAuthStatus] = useState<"connecting" | "local" | "secure">("connecting");
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let resolved = false;

    const timeoutId = setTimeout(() => {
      if (!resolved) {
        console.warn("FX SIGNALS: Auth synchronization timed out or blocked. Operating on Local Drive.");
        resolved = true;
        setLoading(false);
        setAuthStatus("local");
      }
    }, 1500);

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeoutId);
        setUser(firebaseUser);
        setLoading(false);
      }
    }, (error) => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeoutId);
        console.warn("FX SIGNALS: Auth state observer error. Running locally.", error);
        setLoading(false);
        setAuthStatus("local");
      }
    });

    return () => {
      clearTimeout(timeoutId);
      unsubscribe();
    };
  }, []);

  const attemptSignIn = () => {
    if (!isLicenseVerified || user || loading) return;
    
    setAuthStatus("connecting");
    signInAnonymously(auth).then(() => {
      setAuthStatus("secure");
      setAuthError(null);
    }).catch((err) => {
      if (err.code === "auth/admin-restricted-operation") {
        console.info("FX SIGNALS: Cloud sync restricted. Operating on Local Drive.");
        setAuthStatus("local");
        setAuthError(null); // Clear error for user, it's a known configuration state
      } else if (err.code === "auth/network-request-failed" || err.code === "auth/internal-error") {
        console.warn("FX SIGNALS: Network/Internal failure. System running in Offline Mode.");
        setAuthStatus("local");
        setAuthError(null); // Don't show network error to user, just fall back quietly
      } else {
        console.error("FX SIGNALS: Auth encounter failure:", err.message);
        setAuthStatus("local");
        setAuthError(null); // Be extremely aggressive about hiding auth errors to keep app "feeling" stable
      }
    });
  };

  useEffect(() => {
    attemptSignIn();
  }, [isLicenseVerified, user, loading]);

  const handleLicenseSuccess = () => {
    setIsLicenseVerified(true);
    localStorage.setItem("license_verified", "true");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="h-8 w-8 border-4 border-brand-red border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isLicenseVerified) {
    return <LicenseGate onSuccess={handleLicenseSuccess} />;
  }

  // If auth fails or is in progress, we still grant access as a guest
  return (
    <Dashboard 
      user={user} 
      authStatus={authStatus} 
      authError={authError} 
      onRefreshAuth={attemptSignIn}
    />
  );
}
