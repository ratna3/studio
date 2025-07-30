
// src/app/login/page.tsx
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { motion } from 'framer-motion';
import { FcGoogle } from 'react-icons/fc';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

type AuthMode = 'login' | 'signup';

export default function LoginPage() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const { toast } = useToast();
  const { user, userProfile, signIn, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
        if (userProfile?.profileComplete) {
            router.push('/');
        } else {
            router.push('/login/complete-profile');
        }
    }
  }, [user, userProfile, loading, router]);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    try {
      const signedInUser = await signIn();
      if (signedInUser) {
        toast({
          title: 'Success!',
          description: 'You have been signed in successfully.',
        });
        // The useEffect hook in AuthProvider will handle redirection.
      } else {
        throw new Error('Sign in failed');
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Authentication Failed',
        description: 'Could not sign in with Google. Please try again.',
      });
      console.error(error);
    } finally {
      setIsSigningIn(false);
    }
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: 'Coming Soon!',
      description: 'Email/Password authentication is being implemented.',
    });
  }
  
  const handleSkip = () => {
    router.push('/');
  }

  return (
    <div className="flex-grow flex items-center justify-center px-4 py-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="w-full max-w-md bg-card/50 card-border-glow">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl text-primary neon-glow-primary">
              {mode === 'login' ? 'Welcome Back' : 'Create an Account'}
            </CardTitle>
            <CardDescription>
              {mode === 'login' ? 'Sign in to continue to DON.AI' : 'Get started with the ultimate creative suite.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="you@example.com" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" required />
              </div>
              <Button type="submit" className="w-full" disabled>
                {mode === 'login' ? 'Login' : 'Create Account'}
              </Button>
            </form>
            <Separator className="my-4" />
            <div className="space-y-2">
              <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={isSigningIn}>
                {isSigningIn ? <LoadingSpinner /> : <FcGoogle className="mr-2 h-5 w-5" />}
                Sign in with Google
              </Button>
               <Button variant="link" className="w-full text-muted-foreground" onClick={handleSkip}>
                SKIP this BS
              </Button>
            </div>
          </CardContent>
          <CardFooter className="justify-center">
            <button
              onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              {mode === 'login' ? "Don't have an account? Sign Up" : 'Already have an account? Login'}
            </button>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
}
