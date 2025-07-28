
"use client";

import React, { useState } from 'react';
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { codeGenerationAssistant } from '@/ai/flows/code-generator';
import { codeCompletionAssistant } from '@/ai/flows/code-completion-assistant';
import { bugDetectionAssistant } from '@/ai/flows/bug-detector';
import { codeExplanationAssistant } from '@/ai/flows/code-explainer';
import { Wand2, Bug, Search, Lightbulb } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { SnakeLoader } from '../common/SnakeLoader';

type Assistant = 'generator' | 'completer' | 'detector' | 'explainer';

const languages = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'python', label: 'Python' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'go', label: 'Go' },
];

export const AIIDEPage = () => {
  const [inputCode, setInputCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [output, setOutput] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleGenerate = async (assistant: Assistant) => {
    setLoading(true);
    setOutput(null);

    try {
      let result;
      const input = { code: inputCode, language };
      switch (assistant) {
        case 'generator':
          result = await codeGenerationAssistant({ description: inputCode, language });
          break;
        case 'completer':
          result = await codeCompletionAssistant({ codeContext: inputCode, language });
          break;
        case 'detector':
          result = await bugDetectionAssistant(input);
          break;
        case 'explainer':
          result = await codeExplanationAssistant(input);
          break;
      }
      setOutput(result);
    } catch (error) {
      console.error('Error executing AI assistant:', error);
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: 'Failed to get a response from the AI assistant.',
      });
    } finally {
      setLoading(false);
    }
  };
  
  const renderOutput = (activeTab: string) => {
    if (!output) return null;

    switch (activeTab) {
      case 'generator':
        return <pre className="bg-card p-4 rounded-md overflow-x-auto"><code className={`language-${language}`}>{output.code}</code></pre>;
      case 'completer':
        return <pre className="bg-card p-4 rounded-md overflow-x-auto"><code className={`language-${language}`}>{output.completion}</code></pre>;
      case 'explainer':
        return <div className="prose prose-invert max-w-none">{output.explanation}</div>;
      case 'detector':
        if (output.bugs && output.bugs.length > 0) {
          return (
            <div>
              {output.bugs.map((bug: any, index: number) => (
                <div key={index} className="mb-4 p-4 border rounded-md">
                  <p><strong>Severity:</strong> <span className={cn('capitalize', {
                    'text-destructive': bug.severity === 'high',
                    'text-accent': bug.severity === 'medium',
                    'text-primary': bug.severity === 'low',
                  })}>{bug.severity}</span></p>
                  <p><strong>Location:</strong> {bug.location}</p>
                  <p><strong>Description:</strong> {bug.description}</p>
                  <p><strong>Suggestion:</strong></p>
                  <pre className="bg-background/50 p-2 rounded-md mt-2"><code>{bug.suggestion}</code></pre>
                </div>
              ))}
            </div>
          );
        }
        return <p>No bugs found. Your code looks clean!</p>;
      default:
        return null;
    }
  }


  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-24">
        <div className="text-center mb-12">
          <h1 className="font-headline text-5xl md:text-7xl font-bold text-primary neon-glow-primary">DON.AI &lt;&gt; Code</h1>
          <p className="mt-4 text-xl text-muted-foreground">Your AI partner for writing better code, faster.</p>
        </div>

        <Tabs defaultValue="generator" className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-card/50 card-border-glow mb-4">
            <TabsTrigger value="generator"><Wand2 className="mr-2"/> Generator</TabsTrigger>
            <TabsTrigger value="completer"><Lightbulb className="mr-2"/> Completer</TabsTrigger>
            <TabsTrigger value="detector"><Bug className="mr-2"/> Detector</TabsTrigger>
            <TabsTrigger value="explainer"><Search className="mr-2"/> Explainer</TabsTrigger>
          </TabsList>
          
          {['generator', 'completer', 'detector', 'explainer'].map((assistant) => (
             <TabsContent key={assistant} value={assistant}>
              <Card className="bg-card/50 card-border-glow">
                <CardHeader>
                  <CardTitle className="capitalize">{assistant}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="text-sm font-medium">
                          {assistant === 'generator' ? 'Describe what to build...' : 'Your Code...'}
                        </label>
                        <Select onValueChange={setLanguage} defaultValue={language}>
                          <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Language" />
                          </SelectTrigger>
                          <SelectContent>
                            {languages.map(lang => <SelectItem key={lang.value} value={lang.value}>{lang.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <Textarea
                        placeholder={assistant === 'generator' ? 'e.g., a React button component with a loading state' : 'Paste your code here'}
                        value={inputCode}
                        onChange={(e) => setInputCode(e.target.value)}
                        rows={15}
                        className="font-code"
                      />
                    </div>
                    <div>
                       <label className="text-sm font-medium mb-2 block">AI Output</label>
                       <div className="bg-background/50 rounded-md p-4 h-[350px] overflow-auto font-code text-sm relative">
                        {loading && (
                          <div className="absolute inset-0 flex items-center justify-center bg-card/50 z-10">
                            <SnakeLoader className="h-8 w-8 text-primary" />
                          </div>
                        )}
                        {output ? renderOutput(assistant) : <p className="text-muted-foreground">AI response will appear here.</p>}
                      </div>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleGenerate(assistant as Assistant)}
                    disabled={loading}
                    className="w-full"
                  >
                    {loading ? <SnakeLoader className="mr-2 h-4 w-4" /> : 'Run Assistant'}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          ))}

        </Tabs>

      </main>
      <Footer />
    </div>
  );
};

    
