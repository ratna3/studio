// src/app/music-don/page.tsx
'use client';

import {useState} from 'react';
import {Header} from '@/components/layout/Header';
import {Footer} from '@/components/layout/Footer';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
import {Textarea} from '@/components/ui/textarea';
import {Music, Loader2} from 'lucide-react';
import {useToast} from '@/hooks/use-toast';
import {textToSpeech} from '@/ai/flows/text-to-speech';

export default function MusicDonPage() {
  const [prompt, setPrompt] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const {toast} = useToast();

  const handleGenerateMusic = async () => {
    if (!prompt) {
      toast({
        variant: 'destructive',
        title: 'Prompt is empty',
        description: 'Please describe the music you want to create.',
      });
      return;
    }

    setLoading(true);
    setAudioUrl(null);

    try {
      const result = await textToSpeech(prompt);
      if (result.media) {
        setAudioUrl(result.media);
        toast({
          title: 'Music Generated!',
          description: 'Your AI-created audio is ready to play.',
        });
      }
    } catch (error) {
      console.error('Error generating music:', error);
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: 'Failed to generate music from the AI.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen animated-gradient-bg">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-24">
        <div className="text-center mb-12">
          <h1 className="font-headline text-5xl md:text-7xl font-bold text-primary neon-glow-primary">
            Music Don
          </h1>
          <p className="mt-4 text-xl text-muted-foreground">
            Your personal AI recording studio.
          </p>
        </div>
        <Card className="max-w-4xl mx-auto bg-card/50 card-border-glow">
          <CardHeader>
            <CardTitle>AI Music Generation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="music-prompt">Describe the music you want to create.</label>
              <Textarea
                id="music-prompt"
                placeholder="e.g., An epic cinematic orchestral piece with a choir, suitable for a movie trailer."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
              />
            </div>

            <Button
              onClick={handleGenerateMusic}
              disabled={loading || !prompt}
              className="w-full"
            >
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Music className="mr-2" />
              )}
              Generate Music
            </Button>

            {audioUrl && (
              <div className="pt-4">
                <h3 className="text-lg font-semibold mb-2">Generated Audio</h3>
                <audio controls src={audioUrl} className="w-full">
                  Your browser does not support the audio element.
                </audio>
              </div>
            )}
             <p className="text-xs text-center pt-4 text-muted-foreground">
              Coming Soon: A full-featured digital audio workstation to produce, mix, and master your music.
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
