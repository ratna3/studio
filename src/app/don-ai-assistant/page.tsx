
// src/app/don-ai-assistant/page.tsx
'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mic, MicOff, Bot, User, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';
import { donAiAssistant } from '@/ai/flows/don-ai-assistant';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthGuard } from '@/components/layout/AuthGuard';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Message = {
  role: 'user' | 'model';
  content: string;
};

type AssistantStatus = 'idle' | 'listening' | 'processing' | 'speaking';

const supportedLanguages = [
    { code: 'en-US', name: 'English (US)' },
    { code: 'en-IN', name: 'English (India)' },
    { code: 'hi-IN', name: 'Hindi' },
    { code: 'es-ES', name: 'Spanish' },
    { code: 'fr-FR', name: 'French' },
    { code: 'it-IT', name: 'Italian' },
    { code: 'pa-IN', name: 'Punjabi' },
];

function DonAiAssistantContent() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<AssistantStatus>('idle');
  const [transcript, setTranscript] = useState('');
  const [selectedLang, setSelectedLang] = useState('en-US');
  const { toast } = useToast();
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const startGreeting = "I’m not Don—You’re the DON, because you have the power to use me! Let’s get started.";

  // Function to speak text
  const speak = (text: string, lang: string) => {
    return new Promise<void>((resolve) => {
      // Cancel any previous speech
      speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.onstart = () => setStatus('speaking');
      utterance.onend = () => {
        setStatus('idle');
        resolve();
      };
      utterance.onerror = (event) => {
        console.error("SpeechSynthesis Error:", event.error);
        setStatus('idle');
        resolve(); // Resolve even on error to not block the flow
      }
      speechSynthesis.speak(utterance);
    });
  };

  const handleAiResponse = async (userMessage: string, lang: string) => {
    setStatus('processing');
    const newMessages: Message[] = [...messages, { role: 'user', content: userMessage }];
    setMessages(newMessages);

    try {
      const result = await donAiAssistant({
        history: newMessages,
        language: lang,
      });
      
      const aiResponse = result.response;
      setMessages(prev => [...prev, { role: 'model', content: aiResponse }]);
      await speak(aiResponse, lang);

    } catch (error: any) {
      console.error("AI Assistant Error:", error);
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: error.message || 'Could not get a response from the assistant.',
      });
      const fallback = "It seems even this humble assistant is stumped, The DON! Shall we try rephrasing that?";
      setMessages(prev => [...prev, { role: 'model', content: fallback }]);
      await speak(fallback, lang);
    }
  };


  const startConversation = () => {
    setMessages([{ role: 'model', content: startGreeting }]);
    speak(startGreeting, selectedLang);
  };

  // Start listening
  const handleStartListening = () => {
    if (status !== 'idle' && status !== 'speaking') return;

    // If assistant is speaking, interrupt it.
    if (status === 'speaking') {
        speechSynthesis.cancel();
        setStatus('idle');
    }
    
    if (messages.length === 0) {
        startConversation();
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({ variant: 'destructive', title: "Browser not supported", description: "Speech recognition is not available in your browser." });
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = selectedLang;
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onstart = () => setStatus('listening');
    recognition.onresult = (event) => {
      let interimTranscript = '';
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }
      setTranscript(interimTranscript);
      if (finalTranscript) {
        handleAiResponse(finalTranscript, recognition.lang || 'en-US');
        setTranscript('');
      }
    };
    recognition.onerror = (event) => {
      console.error("Speech recognition error", event.error);
      toast({ variant: 'destructive', title: "Recognition Error", description: event.error });
      setStatus('idle');
    };
    recognition.onend = () => {
        if(status === 'listening') {
             setStatus('idle');
        }
    };

    recognition.start();
    recognitionRef.current = recognition;
  };

  useEffect(() => {
    // Clean up on unmount
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      speechSynthesis.cancel();
    };
  }, []);


  const getStatusText = () => {
    switch (status) {
      case 'listening': return 'Listening...';
      case 'processing': return 'Thinking...';
      case 'speaking': return 'Speaking...';
      case 'idle':
      default:
        return messages.length === 0 ? 'Start Conversation' : 'Talk to Don.ai';
    }
  }

  return (
    <div className="flex flex-col flex-grow items-center justify-center animated-gradient-bg px-4 py-24">
      <Card className="w-full max-w-2xl bg-card/70 card-border-glow h-[70vh] flex flex-col">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-center text-primary neon-glow-primary flex items-center justify-center gap-2">
            <Bot /> Don.ai Assistant
          </CardTitle>
           <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Globe className="mr-2 h-4 w-4" />
                  {supportedLanguages.find(l => l.code === selectedLang)?.name}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {supportedLanguages.map(lang => (
                  <DropdownMenuItem key={lang.code} onClick={() => setSelectedLang(lang.code)}>
                    {lang.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
        </CardHeader>
        <CardContent className="flex-grow flex flex-col gap-4 overflow-hidden">
          <ScrollArea className="flex-grow pr-4">
             <div className="space-y-4">
               <AnimatePresence>
                {messages.map((msg, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3 }}
                      className={cn(
                        'flex items-start gap-3 p-3 rounded-lg',
                        msg.role === 'user' ? 'justify-end' : 'justify-start'
                      )}
                    >
                      {msg.role === 'model' && <Bot className="w-6 h-6 text-primary flex-shrink-0" />}
                      <div className={cn(
                          "max-w-md p-3 rounded-lg text-sm",
                          msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'
                      )}>
                          <p style={{whiteSpace: 'pre-wrap'}} dangerouslySetInnerHTML={{ __html: msg.content.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer" class="underline hover:text-accent">$1</a>') }}/>
                      </div>
                      {msg.role === 'user' && <User className="w-6 h-6 text-accent flex-shrink-0" />}
                    </motion.div>
                ))}
                {transcript && (
                     <div className="flex items-start gap-3 p-3 rounded-lg justify-end">
                        <div className="max-w-md p-3 rounded-lg text-sm bg-primary/50 text-primary-foreground/80">
                            {transcript}
                        </div>
                        <User className="w-6 h-6 text-accent flex-shrink-0" />
                    </div>
                )}
               </AnimatePresence>
             </div>
          </ScrollArea>
          <div className="flex-shrink-0 pt-4 border-t border-border">
            <div className="flex flex-col items-center gap-2">
              <Button onClick={handleStartListening} disabled={status === 'processing'} size="lg" className="rounded-full h-16 w-16 p-0 shadow-lg">
                {status === 'listening' && <Mic className="w-8 h-8 animate-pulse" />}
                {status === 'processing' && <LoadingSpinner />}
                {status === 'speaking' && <MicOff className="w-8 h-8" />}
                {status === 'idle' && <Mic className="w-8 h-8" />}
              </Button>
              <p className="text-sm text-muted-foreground">{getStatusText()}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}


export default function DonAiAssistantPage() {
    return (
        <AuthGuard>
            <DonAiAssistantContent/>
        </AuthGuard>
    )
}
