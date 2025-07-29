// src/components/layout/AuthGuard.tsx
'use client';

import { type ReactNode, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LogIn } from 'lucide-react';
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

  if (!user) {
    return (
        <div className="flex-grow flex items-center justify-center px-4">
            <Card className="max-w-md w-full text-center bg-card/50 card-border-glow">
                <CardHeader>
                    <CardTitle className="text-2xl text-primary neon-glow-primary">Access Denied</CardTitle>
                     <CardDescription>You must be logged in to view this page.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Link href="/login">
                        <Button>
                            <LogIn className="mr-2" />
                            Go to Login Page
                        </Button>
                    </Link>
                </CardContent>
            </Card>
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


  return <>{children}</>;
};
