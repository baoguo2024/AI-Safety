import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, formatFriendlyError, googleProvider, testConnection } from '../lib/firebase';
import { syncPrivateUserProfile } from '../lib/firestoreService';

const ADMIN_EMAIL = 'baoguochen1982@gmail.com';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authBusy: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser && currentUser.email && currentUser.emailVerified) {
        try {
          await syncPrivateUserProfile(
            currentUser.uid,
            currentUser.email,
            currentUser.displayName || 'Community Member',
          );
        } catch (err) {
          console.error('Profile sync skipped:', err);
        }
      }
    });
    return unsubscribe;
  }, []);

  const loginWithGoogle = async (): Promise<User | null> => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error) {
      setAuthError(formatFriendlyError(error));
      return null;
    } finally {
      setAuthBusy(false);
    }
  };

  const logout = async (): Promise<void> => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signOut(auth);
    } catch (error) {
      setAuthError(formatFriendlyError(error));
    } finally {
      setAuthBusy(false);
    }
  };

  const isAdmin = Boolean(user && user.emailVerified && user.email === ADMIN_EMAIL);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        authBusy,
        authError,
        clearAuthError: () => setAuthError(null),
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
