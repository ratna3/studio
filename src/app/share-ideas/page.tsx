
// src/app/share-ideas/page.tsx
"use client";

import { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Mail, Lightbulb } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ShareIdeasPage() {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: 'Coming Soon!',
      description: 'The contact form is currently under construction. Please email me directly!',
    });
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow flex items-center justify-center px-4 py-24">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        >
          <Card className="w-full max-w-2xl bg-card/50 card-border-glow">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                 <Lightbulb className="w-16 h-16 text-accent neon-glow-accent" />
              </div>
              <CardTitle className="text-3xl text-primary neon-glow-primary">
                Share Your Ideas
              </CardTitle>
              <CardDescription className="text-accent font-semibold text-lg italic mt-2">
                "I do not laugh at crazy ideas! I make those ideas to life"
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground mb-8">
                Have a project in mind, a question, or just want to connect? Drop me a line below or email me directly at{' '}
                <a href="mailto:ratnakirtiscr@gmail.com" className="text-accent hover:underline">
                  ratnakirtiscr@gmail.com
                </a>.
              </p>
              <form className="space-y-6" onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" placeholder="Your Name" value={formData.name} onChange={handleChange} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" type="email" placeholder="you@example.com" value={formData.email} onChange={handleChange} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Input id="subject" placeholder="What's this about?" value={formData.subject} onChange={handleChange} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="message">Your Idea</Label>
                  <Textarea id="message" placeholder="Describe your brilliant idea here..." rows={6} value={formData.message} onChange={handleChange} required />
                </div>
                <Button type="submit" className="w-full">
                  <Mail className="mr-2" /> Send Message
                </Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </main>
      <Footer />
    </div>
  );
}
