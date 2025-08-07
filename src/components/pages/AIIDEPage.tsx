
"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { codeGenerationAssistant } from '@/ai/flows/code-generator';
import { bugDetectionAssistant, type BugDetectionAssistantOutput } from '@/ai/flows/bug-detector';
import { codeExplanationAssistant } from '@/ai/flows/code-explainer';
import { Wand2, Bug, Search } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/hooks/useAuth';

type AssistantAction = 'generate' | 'explain' | 'detect';

const GUEST_AI_LIMIT = 5;
const GUEST_USAGE_KEY = 'guestAiIdeUsage';

const languages = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'python', label: 'Python' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'go', label: 'Go' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
];

export const AIIDEPage = () => {
  const [prompt, setPrompt] = useState('');
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [output, setOutput] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [activeAction, setActiveAction] = useState<AssistantAction | null>(null);
  const { toast } = useToast();
  const { uid } = useAuth();

  const handleRunAction = async (action: AssistantAction) => {
    if (!uid) {
        let guestUsage = parseInt(localStorage.getItem(GUEST_USAGE_KEY) || '0', 10);
        if (guestUsage >= GUEST_AI_LIMIT) {
            toast({ variant: 'destructive', title: 'Guest Limit Reached', description: 'Please log in to continue using AI features.' });
            return;
        }
        localStorage.setItem(GUEST_USAGE_KEY, (guestUsage + 1).toString());
    }

    setLoading(true);
    setActiveAction(action);
    setOutput(null);

    try {
      let result;
      switch (action) {
        case 'generate':
          if (!prompt) {
            toast({ variant: 'destructive', title: 'Prompt is empty', description: 'Please describe what you want to build.' });
            setLoading(false);
            setActiveAction(null);
            return;
          }
          result = await codeGenerationAssistant({ description: prompt, language, userId: uid });
          if(result.code) setCode(result.code);
          toast({ title: "Code Generated!", description: "The AI has generated your code."});
          break;
        case 'detect':
          if (!code) {
             toast({ variant: 'destructive', title: 'No code to analyze', description: 'Please enter some code to detect bugs.' });
             setLoading(false);
             setActiveAction(null);
             return;
          }
          result = await bugDetectionAssistant({ code, language, userId: uid });
          setOutput(result);
          break;
        case 'explain':
           if (!code) {
             toast({ variant: 'destructive', title: 'No code to explain', description: 'Please enter some code to explain.' });
             setLoading(false);
             setActiveAction(null);
             return;
           }
          result = await codeExplanationAssistant({ code, language, userId: uid });
          setOutput(result);
          break;
      }
    } catch (error: any) {
      console.error(`Error executing AI assistant (${action}):`, error);
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: error.message || 'Failed to get a response from the AI assistant.',
      });
    } finally {
      setLoading(false);
      setActiveAction(null);
    }
  };
  
  const renderOutput = () => {
    if (loading && activeAction !== 'generate') return <div className="flex items-center justify-center h-full"><LoadingSpinner /></div>;
    if (!output) return <p className="text-muted-foreground text-center p-4">AI response will appear here.</p>;

    if (output.explanation) {
      return <div className="prose prose-invert max-w-none p-4 whitespace-pre-wrap">{output.explanation}</div>;
    }

    if (output.bugs) {
      const bugs = output.bugs as BugDetectionAssistantOutput['bugs'];
      if (bugs.length > 0) {
        return (
          <div className="space-y-4 p-1">
            {bugs.map((bug, index) => (
              <Card key={index} className="bg-background/50">
                <CardHeader className="p-3">
                   <CardTitle className="text-base flex items-center justify-between">
                     <span>{bug.location}</span>
                     <span className={cn('capitalize text-sm px-2 py-1 rounded-md', {
                      'bg-destructive/80 text-destructive-foreground': bug.severity === 'high',
                      'bg-accent/80 text-accent-foreground': bug.severity === 'medium',
                      'bg-primary/80 text-primary-foreground': bug.severity === 'low',
                    })}>{bug.severity}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <p className="text-sm mb-2">{bug.description}</p>
                  <p className="text-xs text-muted-foreground mb-1">Suggestion:</p>
                  <pre className="bg-background/50 p-2 rounded-md text-xs font-code"><code>{bug.suggestion}</code></pre>
                </CardContent>
              </Card>
            ))}
          </div>
        );
      }
      return <p className="text-muted-foreground p-4 text-center">No bugs found. Your code looks clean!</p>;
    }

    return <p className="text-muted-foreground text-center p-4">Unsupported output format.</p>;
  }

  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-grow container mx-auto px-4 py-24">
        <div className="text-center mb-12">
          <h1 className="font-headline text-5xl md:text-7xl font-bold text-primary neon-glow-primary">DON.AI &lt;&gt; Code</h1>
          <p className="mt-4 text-xl text-muted-foreground">Your AI partner for writing better code, faster.</p>
        </div>

        <Card className="bg-card/50 card-border-glow">
            <CardHeader>
                <CardTitle className="flex items-center justify-between">
                    <span>AI Code Assistant</span>
                     <Select onValueChange={setLanguage} defaultValue={language}>
                        <SelectTrigger className="w-[180px] bg-background">
                            <SelectValue placeholder="Language" />
                        </SelectTrigger>
                        <SelectContent>
                            {languages.map(lang => <SelectItem key={lang.value} value={lang.value}>{lang.label}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Left Panel: Prompt and Code Editor */}
                    <div className="space-y-4">
                        <div>
                            <Label className="text-sm font-medium mb-2 block">Prompt</Label>
                            <Textarea
                                placeholder="e.g., a React button component with a loading state"
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                rows={5}
                                className="font-code"
                            />
                            <Button onClick={() => handleRunAction('generate')} disabled={loading} className="w-full mt-2">
                                {loading && activeAction === 'generate' ? <LoadingSpinner /> : <Wand2 />}
                                Generate Code
                            </Button>
                        </div>
                        <Separator />
                        <div>
                            <Label className="text-sm font-medium mb-2 block">Code Editor</Label>
                            <Textarea
                                placeholder="Your code will appear here. You can also paste your own code."
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                rows={15}
                                className="font-code h-[320px]"
                            />
                        </div>
                    </div>

                    {/* Right Panel: AI Actions and Output */}
                    <div className="space-y-4">
                       <div className="grid grid-cols-2 gap-2">
                            <Button onClick={() => handleRunAction('explain')} disabled={loading || !code} variant="outline">
                                 {loading && activeAction === 'explain' ? <LoadingSpinner /> : <Search />}
                                 Explain Code
                            </Button>
                             <Button onClick={() => handleRunAction('detect')} disabled={loading || !code} variant="outline">
                                {loading && activeAction === 'detect' ? <LoadingSpinner /> : <Bug />}
                                Detect Bugs
                            </Button>
                       </div>
                        <div>
                            <Label className="text-sm font-medium mb-2 block">AI Output</Label>
                            <div className="bg-background/50 rounded-md h-[468px] overflow-auto text-sm relative">
                                {renderOutput()}
                            </div>
                        </div>
                    </div>
                </div>
                 <p className="text-xs text-center mt-2 text-muted-foreground">(5 free AI actions per day for guests)</p>
            </CardContent>
        </Card>
      </main>
    </div>
  );
};
