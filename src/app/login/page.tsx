// src/app/login/page.tsx
"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { motion } from 'framer-motion';
import { FcGoogle } from 'react-icons/fc';
import { useToast } from '@/hooks/use-toast';

type AuthMode = 'login' | 'signup';

export default function LoginPage() {
  const [mode, setMode] = useState<AuthMode>('login');
  const { toast } = useToast();

  const handleGoogleSignIn = () => {
    toast({
      title: 'Coming Soon!',
      description: 'Google Sign-In is being implemented.',
    });
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: 'Coming Soon!',
      description: 'Email/Password authentication is being implemented.',
    });
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow flex items-center justify-center px-4 py-24">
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
                <Button type="submit" className="w-full">
                  {mode === 'login' ? 'Login' : 'Create Account'}
                </Button>
              </form>
              <Separator className="my-6" />
              <Button variant="outline" className="w-full" onClick={handleGoogleSignIn}>
                <FcGoogle className="mr-2 h-5 w-5" />
                Sign in with Google
              </Button>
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
      </main>
      <Footer />
    </div>
  );
}

// We need to add the react-icons package for the Google icon
// Adding it here as a comment to ensure it's installed.
// package.json: "react-icons": "^5.2.1"
