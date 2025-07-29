
// src/hooks/useAuth.tsx
'use client';

import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { useRouter, usePathname } from 'next/navigation';
import { auth, signInWithGoogle, signOutUser, getUserProfile } from '@/lib/firebase';
import { SnakeLoader } from '@/components/common/SnakeLoader';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';

interface UserProfile {
  [key: string]: any;
}

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signIn: () => Promise<User | null>;
  signOut: () => Promise<void>;
  reloadUserProfile: () => Promise<void>;
  uid: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const fetchUserProfile = async (uid: string) => {
    const profile = await getUserProfile(uid);
    setUserProfile(profile);
    return profile;
  };

  const reloadUserProfile = async () => {
    if (user) {
      await fetchUserProfile(user.uid);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setLoading(true);
      setUser(user);
      if (user) {
        const profile = await fetchUserProfile(user.uid);
        if (profile && !profile.profileComplete) {
          if (pathname !== '/login/complete-profile') {
            router.push('/login/complete-profile');
          }
        } else if (pathname.startsWith('/login')) {
          router.push('/');
        }
      } else {
        setUserProfile(null);
        if (!pathname.startsWith('/login') && !['/', '/about', '/license', '/share-ideas'].includes(pathname)) {
          // You can refine which pages are public
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = {
    user,
    userProfile,
    loading,
    signIn: signInWithGoogle,
    signOut: signOutUser,
    reloadUserProfile,
    uid: user?.uid || null,
  };

  if (loading) {
    return (
      <div className="flex-grow flex items-center justify-center min-h-screen">
        <SnakeLoader className="h-12 w-12" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={value}>
        {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
