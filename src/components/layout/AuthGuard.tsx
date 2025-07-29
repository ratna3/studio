// src/components/layout/AuthGuard.tsx
'use client';

import { useState, useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LogIn } from 'lucide-react';
import { Header } from './Header';
import { Footer } from './Footer';

interface AuthGuardProps {
  children: ReactNode;
}

// NOTE: This is a placeholder for a real authentication check.
// In a real app, you would replace this with a check against an auth provider (e.g., Firebase Auth).
const useAuth = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate checking for an authenticated user.
    // Replace this with your actual auth logic.
    const checkAuth = async () => {
      // For now, we'll assume the user is not authenticated.
      setIsAuthenticated(false); 
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  return { isAuthenticated, isLoading };
};


export const AuthGuard = ({ children }: AuthGuardProps) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow flex items-center justify-center">
                <p>Loading...</p>
            </main>
            <Footer />
        </div>
    );
  }

  if (!isAuthenticated) {
    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow flex items-center justify-center px-4">
                <Card className="max-w-md w-full text-center bg-card/50 card-border-glow">
                    <CardHeader>
                        <CardTitle className="text-2xl text-primary neon-glow-primary">Access Denied</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="mb-6 text-muted-foreground">You must be logged in to view this page.</p>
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
