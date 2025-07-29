
// src/components/layout/AuthGuard.tsx
'use client';

import { type ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { SnakeLoader } from '../common/SnakeLoader';

interface AuthGuardProps {
  children: ReactNode;
}

export const AuthGuard = ({ children }: AuthGuardProps) => {
  const { user, userProfile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user && userProfile && !userProfile.profileComplete) {
      router.push('/login/complete-profile');
    }
  }, [user, userProfile, loading, router]);


  if (loading) {
    return (
        <div className="flex-grow flex items-center justify-center">
            <SnakeLoader className="h-12 w-12"/>
        </div>
    );
  }
  
  if (user && userProfile && !userProfile.profileComplete) {
    return (
        <div className="flex-grow flex items-center justify-center">
            <p>Redirecting to complete your profile...</p>
            <SnakeLoader className="h-12 w-12"/>
        </div>
    );
  }

  // Allow guest access
  return <>{children}</>;
};
