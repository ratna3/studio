
// src/app/don-ai-assistant/page.tsx
'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mic, MicOff, Bot, User, Globe, SendHorizonal, X } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import Image from 'next/image';
import { AnimatedDonAiLogo } from '@/components/common/animations/AnimatedDonAiLogo';

type MessagePart = {
    text?: string;
    media?: {
        url: string;
        contentType?: string;
    }
}

type Message = {
  id: string;
  role: 'user' | 'model';
  content: MessagePart[];
};

type AssistantStatus = 'idle' | 'listening' | 'processing' | 'speaking';

const supportedLanguages = [
    { code: 'en-US', name: 'English (US)' },
    { code: 'en-IN', name: 'English (India)' },
    { code: 'as-IN', name: 'Assamese' },
    { code: 'bn-IN', name: 'Bengali' },
    { code: 'brx-IN', name: 'Bodo' },
    { code: 'doi-IN', name: 'Dogri' },
    { code: 'fr-FR', name: 'French' },
    { code: 'gu-IN', name: 'Gujarati' },
    { code: 'hi-IN', name: 'Hindi' },
    { code: 'it-IT', name: 'Italian' },
    { code: 'kn-IN', name: 'Kannada' },
    { code: 'ks-IN', name: 'Kashmiri' },
    { code: 'kok-IN', name: 'Konkani' },
    { code: 'mai-IN', name: 'Maithili' },
    { code: 'ml-IN', name: 'Malayalam' },
    { code: 'mni-IN', name: 'Manipuri (Meitei)'},
    { code: 'mr-IN', name: 'Marathi' },
    { code: 'ne-NP', name: 'Nepali' },
    { code: 'or-IN', name: 'Odia' },
    { code: 'pa-IN', name: 'Punjabi' },
    { code: 'sa-IN', name: 'Sanskrit' },
    { code: 'sat-IN', name: 'Santali' },
    { code: 'sd-IN', 'name': 'Sindhi' },
    { code: 'es-ES', name: 'Spanish' },
    { code: 'ta-IN', name: 'Tamil' },
    { code: 'te-IN', name: 'Telugu' },
    { code: 'ur-IN', name: 'Urdu' },
];

function DonAiAssistantContent() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<AssistantStatus>('idle');
  const [transcript, setTranscript] = useState('');
  const [inputText, setInputText] = useState('');
  const [selectedLang, setSelectedLang] = useState('en-US');

  const { toast } = useToast();
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const startGreeting = "I’m not Don—You’re the DON, because you have the power to use me! Let’s get started.";

  // Function to speak text
  const speak = (text: string, lang: string) => {
    return new Promise<void>((resolve) => {
      speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.onstart = () => setStatus('speaking');
      utterance.onend = () => {
        setStatus('idle');
        resolve();
      };
      utterance.onerror = (event) => {
        // The "interrupted" error is common if the user speaks again before the utterance finishes.
        // We don't want to show an error toast for this expected behavior.
        if (event.error === 'interrupted') {
          console.log("Speech synthesis interrupted by user.");
        } else {
          console.error("SpeechSynthesis Error:", event.error);
          toast({ variant: 'destructive', title: "Speech Error", description: "Could not play the assistant's voice."});
        }
        setStatus('idle');
        resolve();
      }
      speechSynthesis.speak(utterance);
    });
  };
  
  const handleAiResponse = async (userMessage: MessagePart[], lang: string) => {
      setStatus('processing');
      const newMessages: Message[] = [...messages, { id: `user-${Date.now()}`, role: 'user', content: userMessage }];
      setMessages(newMessages);

      try {
          const historyForApi = newMessages.map(msg => ({
              ...msg,
              content: msg.content.map(part => {
                  // Only include parts with content.
                  const newPart: any = {};
                  if (part.text) newPart.text = part.text;
                  if (part.media) newPart.media = part.media;
                  return newPart;
              }).filter(p => Object.keys(p).length > 0)
          }));


          const result = await donAiAssistant({
              history: historyForApi.map(m => ({role: m.role, content: m.content})),
              language: lang,
          });
          
          const aiResponseContent: MessagePart[] = [{text: result.response}];
          if(result.media?.url) {
              aiResponseContent.push({ media: result.media });
          }

          const responseForSpeech = result.response.replace(/\*/g, '');

          setMessages(prev => [...prev, { id: `model-${Date.now()}`, role: 'model', content: aiResponseContent }]);
          await speak(responseForSpeech, lang);

      } catch (error: any) {
          console.error("AI Assistant Error:", error);
          const fallback = "It seems even this humble assistant is stumped, The DON! Shall we try rephrasing that?";
          setMessages(prev => [...prev, { id: `model-${Date.now()}`, role: 'model', content: [{text: fallback}] }]);
          await speak(fallback, lang);
      } finally {
        setStatus('idle');
      }
  };


  const startConversation = () => {
    setMessages([{ id: `model-${Date.now()}`, role: 'model', content: [{ text: startGreeting }] }]);
    speak(startGreeting, selectedLang);
  };

  const handleStartListening = () => {
    if (status !== 'idle' && status !== 'speaking') return;
    if (status === 'speaking') {
        speechSynthesis.cancel();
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
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          setTranscript(prev => prev + event.results[i][0].transcript);
        }
      }
      if (finalTranscript) {
        handleAiResponse([{text: finalTranscript}], recognition.lang || 'en-US');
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
    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
      speechSynthesis.cancel();
    };
  }, []);
  
  const handleSendMessage = () => {
    if (!inputText) return;
    const content: MessagePart[] = [{ text: inputText }];
    
    handleAiResponse(content, selectedLang);
    setInputText('');
  };

  const getStatusText = () => {
    switch (status) {
      case 'listening': return 'Listening...';
      case 'processing': return 'Thinking...';
      case 'speaking': return 'Speaking...';
      case 'idle':
      default:
        return messages.length === 0 ? 'Start Conversation' : 'Tap mic or type to talk to Don.ai';
    }
  }

  const formatText = (text: string = '') => {
    const linkRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s]+)/g;
    
    let formattedText = text
      .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')
      .replace(/\*(.*?)\*/g, '<i>$1</i>');
      
    formattedText = formattedText.replace(linkRegex, (match, text, url1, url2) => {
        const url = url1 || url2;
        const linkText = text || url;
        return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="underline hover:text-accent">${linkText}</a>`;
    });

    return formattedText;
  }

  return (
    <div className="flex flex-col flex-grow items-center justify-center animated-gradient-bg px-4 py-24">
      <Card className="w-full max-w-2xl bg-card/70 card-border-glow h-[80vh] flex flex-col">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-center text-primary neon-glow-primary flex items-center justify-center gap-2">
            <AnimatedDonAiLogo size={40} /> Don.ai Assistant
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
            {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center">
                    <motion.div
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 260, damping: 20 }}
                        className="flex flex-col items-center"
                    >
                        <div className="flex justify-center mb-4">
                            <AnimatedDonAiLogo />
                        </div>
                        <h2 className="text-2xl font-bold text-foreground">Hello! DON </h2>
                        <p className="text-muted-foreground">How can I assist you today?</p>
                    </motion.div>
                </div>
            )}
             <div className="space-y-4">
               <AnimatePresence>
                {messages.map((msg) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3 }}
                      className={cn(
                        'flex items-start gap-3 p-3 rounded-lg',
                        msg.role === 'user' ? 'justify-end' : 'justify-start'
                      )}
                    >
                      {msg.role === 'model' && <Bot className="w-6 h-6 text-primary flex-shrink-0 mt-1" />}
                      <div className={cn(
                          "max-w-md p-3 rounded-lg text-sm space-y-2 shadow-md",
                          msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'
                      )}>
                          {msg.content.map((part, partIndex) => (
                            <div key={partIndex}>
                                {part.text && <p style={{whiteSpace: 'pre-wrap'}} dangerouslySetInnerHTML={{ __html: formatText(part.text) }}/>}
                                {part.media?.url && (part.media.contentType?.startsWith('image/') || part.media.url.startsWith('data:image')) ?
                                  <Image src={part.media.url} width={300} height={300} alt="User media" className="rounded-md mt-2" />
                                : part.media?.url && (part.media.contentType?.startsWith('application/pdf')) ?
                                  <a href={part.media.url} target="_blank" rel="noopener noreferrer" className="text-accent underline flex items-center gap-2 mt-2">
                                     Attached PDF
                                  </a>
                                  : null
                                }
                            </div>
                          ))}
                      </div>
                      {msg.role === 'user' && <User className="w-6 h-6 text-accent flex-shrink-0 mt-1" />}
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
                <div className="relative w-full">
                    <div className="flex items-center gap-2 w-full">
                        <Textarea 
                            placeholder="Type a message..."
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            onKeyDown={(e) => {
                                if(e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSendMessage();
                                }
                            }}
                            rows={1}
                            className="max-h-24"
                        />
                        <Button size="icon" onClick={handleSendMessage} disabled={(status !== 'idle' && status !== 'speaking') || !inputText}>
                            {status === 'processing' ? <LoadingSpinner size={20}/> : <SendHorizonal/>}
                        </Button>
                        <Button onClick={handleStartListening} disabled={status === 'processing' || status === 'listening'} size="icon">
                            {status === 'listening' ? <MicOff className="animate-pulse text-destructive" /> : <Mic />}
                        </Button>
                    </div>
                </div>
              <p className="text-xs text-muted-foreground mt-2">{getStatusText()}</p>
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

    

    



    