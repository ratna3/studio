// src/components/layout/AuthGuard.tsx
'use client';

import { type ReactNode } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LogIn } from 'lucide-react';
import { Header } from './Header';
import { Footer } from './Footer';
import { useAuth } from '@/hooks/useAuth';
import { SnakeLoader } from '../common/SnakeLoader';

interface AuthGuardProps {
  children: ReactNode;
}

export const AuthGuard = ({ children }: AuthGuardProps) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow flex items-center justify-center">
                <SnakeLoader className="h-12 w-12"/>
            </main>
            <Footer />
        </div>
    );
  }

  if (!user) {
    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow flex items-center justify-center px-4">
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
            </main>
            <Footer />
        </div>
    );
  }

  return <>{children}</>;
};
