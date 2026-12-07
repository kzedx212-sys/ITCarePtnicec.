import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { apiRequest, setAuthToken } from '../lib/api.ts';
import type { NotificationItem, UserAccount } from '../types.ts';

interface AuthContextValue {
  user: UserAccount | null;
  loading: boolean;
  notifications: NotificationItem[];
  unreadCount: number;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (payload: {
    email: string;
    password: string;
    fullName: string;
    memberCode: string;
    phone: string;
    department: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: number) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateProfile: (payload: {
    fullName: string;
    memberCode: string;
    phone: string;
    department: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const refreshNotifications = useCallback(async () => {
    try {
      const items = await apiRequest<NotificationItem[]>('/api/notifications');
      setNotifications(items);
    } catch {
      // ignore if unauthenticated
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiRequest<{ user: UserAccount }>('/api/auth/me');
      setUser(res.user);
      await refreshNotifications();
    } catch {
      setUser(null);
      setNotifications([]);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const idToken = await firebaseUser.getIdToken();
          setAuthToken(idToken);
          const res = await apiRequest<{ user: UserAccount }>('/api/auth/sync-google', {
            method: 'POST',
          });
          setUser(res.user);
          await refreshNotifications();
        } catch (err) {
          console.error('Failed to sync Firebase user:', err);
          setAuthToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [refreshNotifications]);

  const loginWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleAuthProvider);
    const idToken = await result.user.getIdToken();
    setAuthToken(idToken);
    const res = await apiRequest<{ user: UserAccount }>('/api/auth/sync-google', {
      method: 'POST',
    });
    setUser(res.user);
    await refreshNotifications();
    setAuthModalOpen(false);
  };

  const loginWithEmail = async (email: string, password: string) => {
    const res = await apiRequest<{ token: string; user: UserAccount }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    );
    setAuthToken(res.token);
    setUser(res.user);
    await refreshNotifications();
    setAuthModalOpen(false);
  };

  const registerWithEmail = async (payload: {
    email: string;
    password: string;
    fullName: string;
    memberCode: string;
    phone: string;
    department: string;
  }) => {
    const res = await apiRequest<{ token: string; user: UserAccount }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    setAuthToken(res.token);
    setUser(res.user);
    await refreshNotifications();
    setAuthModalOpen(false);
  };

  const logout = async () => {
    setAuthToken(null);
    setUser(null);
    setNotifications([]);
    try {
      await signOut(auth);
    } catch {
      // ignore if local session only
    }
  };

  const markNotificationRead = async (id: number) => {
    await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  const markAllNotificationsRead = async () => {
    await apiRequest('/api/notifications/read-all', { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const updateProfile = async (payload: {
    fullName: string;
    memberCode: string;
    phone: string;
    department: string;
  }) => {
    const res = await apiRequest<{ user: UserAccount }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    setUser(res.user);
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        notifications,
        unreadCount,
        authModalOpen,
        setAuthModalOpen,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        logout,
        refreshUser,
        refreshNotifications,
        markNotificationRead,
        markAllNotificationsRead,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
