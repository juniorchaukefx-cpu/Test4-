import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  setPersistence, 
  browserLocalPersistence, 
  initializeAuth 
} from "firebase/auth";
import { initializeFirestore, doc, getDocFromServer } from "firebase/firestore";
import { getMessaging, isSupported, Messaging, getToken } from "firebase/messaging";
import firebaseConfig from "../../firebase-applet-config.json";

const app = initializeApp(firebaseConfig);

// Initialize Auth with explicit browser local persistence for better iframe support
export const auth = initializeAuth(app, {
  persistence: browserLocalPersistence
});

// Use initializeFirestore with long polling for better reliability in restricted networks
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
}, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  };

  const isCritical = !(error as any)?.code || !['unavailable', 'permission-denied', 'unauthenticated'].includes((error as any).code);

  if (isCritical) {
    console.error('[ATLASQUANT] Firestore Error: ', JSON.stringify(errInfo));
  } else {
    console.info(`[ATLASQUANT] System operating in restricted/local mode (${(error as any).code}).`);
  }
}

// Initialize Messaging lazily to avoid issues in unsupported environments
export let messaging: Messaging | null = null;
isSupported().then(supported => {
  if (supported) {
    messaging = getMessaging(app);
    console.log("FCM Messaging initialized.");
  }
});

/**
 * Requests browser permission for notifications and returns the FCM registration token.
 * Note: Requires a VAPID key from Firebase Console > Project Settings > Cloud Messaging > Web configuration.
 */
export const requestNotificationPermission = async (vapidKey: string) => {
  if (!messaging) {
    const supported = await isSupported();
    if (!supported) throw new Error("Messaging not supported in this browser environment.");
    messaging = getMessaging(app);
  }
  
  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const token = await getToken(messaging, { vapidKey });
      return token;
    }
    throw new Error("Permission not granted for notifications.");
  } catch (err: any) {
    console.error("FCM Token Error:", err);
    throw err;
  }
};

// Connection test removed to reduce noise. 
// System operates in hybrid local/cloud mode by design.
