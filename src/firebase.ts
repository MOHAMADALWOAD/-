import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const BOOTSTRAPPED_ADMIN_EMAIL = 'mdthr6250@gmail.com';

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

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function signInWithGoogle() {
  googleProvider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, googleProvider);
}

export async function signInAdminWithPassword(password: string) {
  return signInWithEmailAndPassword(auth, BOOTSTRAPPED_ADMIN_EMAIL, password);
}

export async function setupAdminPassword(password: string) {
  const cred = await createUserWithEmailAndPassword(auth, BOOTSTRAPPED_ADMIN_EMAIL, password);
  await sendEmailVerification(cred.user);
  return cred;
}

export async function sendAdminPasswordReset() {
  return sendPasswordResetEmail(auth, BOOTSTRAPPED_ADMIN_EMAIL);
}

export async function resendVerificationEmail() {
  if (!auth.currentUser) throw new Error('يرجى تسجيل الدخول أولاً.');
  await sendEmailVerification(auth.currentUser);
}

export function formatAdminAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const code = (err as { code?: string })?.code ?? '';
  if (code === 'auth/operation-not-allowed' || raw.includes('operation-not-allowed')) {
    return 'يجب تفعيل خيار Email/Password من لوحة Firebase Console (Authentication ← Sign-in method ← Email/Password) مرة واحدة أولاً.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    raw.includes('invalid-credential')
  ) {
    return 'كلمة السر غير صحيحة أو لم يتم تعيين كلمة سر لحساب الأدمن بعد. اضغط «نسيت / تعيين كلمة السر» بالأسفل.';
  }
  if (code === 'auth/email-already-in-use' || raw.includes('email-already-in-use')) {
    return 'هذا الحساب مفعّل مسبقًا. اضغط «نسيت / تعيين كلمة السر» بالأسفل ليصلك رابط اختيار كلمة السر عبر البريد.';
  }
  if (code === 'auth/weak-password' || raw.includes('weak-password')) {
    return 'كلمة السر ضعيفة. أدخل 6 أحرف على الأقل.';
  }
  if (code === 'auth/too-many-requests' || raw.includes('too-many-requests')) {
    return 'محاولات كثيرة متتالية. انتظر قليلًا ثم أعد المحاولة.';
  }
  return raw;
}

export async function signOutUser() {
  return signOut(auth);
}

testConnection();
