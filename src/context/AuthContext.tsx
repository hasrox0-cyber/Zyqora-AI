import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import {
  ensureUserDocuments,
  type SubscriptionDoc,
  type UserPreferencesDoc,
  type UserProfileDoc,
} from '../lib/firestoreStore';

interface AuthContextValue {
  user: User | null;
  profile: UserProfileDoc | null;
  preferences: UserPreferencesDoc | null;
  subscription: SubscriptionDoc | null;
  loading: boolean;
  isAdmin: boolean;
  getToken: () => Promise<string>;
  refreshAccount: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileDoc | null>(null);
  const [preferences, setPreferences] = useState<UserPreferencesDoc | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionDoc | null>(null);
  const [loading, setLoading] = useState(true);

  const syncAccountDocs = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setPreferences(null);
      setSubscription(null);
      return;
    }
    try {
      const docs = await ensureUserDocuments({
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        displayName: firebaseUser.displayName || '',
        photoURL: firebaseUser.photoURL || undefined,
      });
      setProfile(docs.profile);
      setPreferences(docs.preferences);
      setSubscription(docs.subscription);
    } catch (err) {
      console.error('Failed to sync user documents:', err);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      await syncAccountDocs(nextUser);
      setLoading(false);
    });
    return () => unsub();
  }, [syncAccountDocs]);

  useEffect(() => {
    if (preferences?.reducedMotion) {
      document.documentElement.classList.add('reduced-motion');
    } else {
      document.documentElement.classList.remove('reduced-motion');
    }
  }, [preferences?.reducedMotion]);

  const getToken = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error('Not authenticated.');
    }
    return auth.currentUser.getIdToken();
  }, []);

  const refreshAccount = useCallback(async () => {
    await syncAccountDocs(auth.currentUser);
  }, [syncAccountDocs]);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleAuthProvider);
    await syncAccountDocs(cred.user);
  }, [syncAccountDocs]);

  const signInWithEmail = useCallback(
    async (email: string, password: string, rememberMe = true) => {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      const cred = await signInWithEmailAndPassword(auth, email, password);
      await syncAccountDocs(cred.user);
    },
    [syncAccountDocs]
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name });
      await sendEmailVerification(cred.user);
      await syncAccountDocs(cred.user);
    },
    [syncAccountDocs]
  );

  const sendResetEmail = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) throw new Error('No active user session.');
    await sendEmailVerification(auth.currentUser);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const deleteAccount = useCallback(async () => {
    if (!auth.currentUser) throw new Error('No active user session.');
    await deleteUser(auth.currentUser);
  }, []);

  const isAdmin = Boolean(
    user &&
      ((user.email?.toLowerCase() === 'hasrox0@gmail.com' && user.emailVerified) ||
        profile?.role === 'admin')
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        preferences,
        subscription,
        loading,
        isAdmin,
        getToken,
        refreshAccount,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        sendResetEmail,
        resendVerificationEmail,
        logout,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
