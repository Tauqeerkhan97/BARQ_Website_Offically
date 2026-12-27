import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const SUPERADMIN_EMAIL = 'tauqeer4779khan@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return signOut(auth);
}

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
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatReadableError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!(error instanceof Error)) return fallback;
  const raw = error.message;
  try {
    const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    const inner = (parsed.error || '').toLowerCase();
    if (inner.includes('quota exceeded')) {
      return 'Daily database quota reached. Please try again tomorrow.';
    }
    if (inner.includes('permission') || inner.includes('insufficient')) {
      return 'You do not have permission to perform this action.';
    }
    if (inner.includes('offline')) {
      return 'You appear to be offline. Check your connection and try again.';
    }
    return parsed.error || fallback;
  } catch {
    const lower = raw.toLowerCase();
    if (lower.includes('popup-closed-by-user')) {
      return 'Sign-in window was closed before completing login.';
    }
    if (lower.includes('popup-blocked')) {
      return 'Sign-in popup was blocked by your browser. Please allow popups and try again.';
    }
    if (lower.includes('unauthorized-domain')) {
      return 'This domain is not yet authorized in Firebase Authentication.';
    }
    if (lower.includes('quota exceeded')) {
      return 'Daily database quota reached. Please try again tomorrow.';
    }
    if (lower.includes('offline')) {
      return 'No connection to the server. Please check your internet.';
    }
    return raw || fallback;
  }
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied on non-existent test doc confirms live connectivity to Firestore
    return true;
  }
}
