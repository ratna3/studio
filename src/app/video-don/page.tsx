
// src/app/video-don/page.tsx
'use client';

import {useState} from 'react';
import {Header} from '@/components/layout/Header';
import {Footer} from '@/components/layout/Footer';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
import {Textarea} from '@/components/ui/textarea';
import {Clapperboard} from 'lucide-react';
import {useToast} from '@/hooks/use-toast';
import { videoGeneration } from '@/ai/flows/video-generation';
import { SnakeLoader } from '@/components/common/SnakeLoader';

export default function VideoDonPage() {
  const [prompt, setPrompt] = useState('');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const {toast} = useToast();

  const handleGenerateVideo = async () => {
    if (!prompt) {
      toast({
        variant: 'destructive',
        title: 'Prompt is empty',
        description: 'Please describe the video you want to create.',
      });
      return;
    }
    setLoading(true);
    setVideoUrl(null);
    try {
      const result = await videoGeneration(prompt);
      if (result.video) {
        setVideoUrl(result.video);
        toast({
          title: 'Video Generated!',
          description: 'Your AI-created video is ready to play.',
        });
      }
    } catch (error) {
      console.error('Error generating video:', error);
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: 'Failed to generate video from the AI. This feature is experimental and may have low quota.',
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
            Video Don
          </h1>
          <p className="mt-4 text-xl text-muted-foreground">
            Craft compelling stories with AI precision.
          </p>
        </div>
        <Card className="max-w-4xl mx-auto bg-card/50 card-border-glow">
          <CardHeader>
            <CardTitle>AI Video Generation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="video-prompt">Describe the video you want to create.</label>
              <Textarea
                id="video-prompt"
                placeholder="e.g., A majestic dragon soaring over a mystical forest at dawn."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
              />
            </div>

            <Button
              onClick={handleGenerateVideo}
              disabled={loading || !prompt}
              className="w-full"
            >
              {loading ? (
                <SnakeLoader className="mr-2 h-4 w-4" />
              ) : (
                <Clapperboard className="mr-2" />
              )}
              Generate Video
            </Button>
            
            {loading && (
              <div className="pt-4 text-center text-muted-foreground">
                <p>Generating video... This may take a minute or two.</p>
                <p>Please do not navigate away from the page.</p>
              </div>
            )}

            {videoUrl && !loading && (
              <div className="pt-4">
                <h3 className="text-lg font-semibold mb-2">Generated Video</h3>
                <video controls src={videoUrl} className="w-full rounded-md" />
              </div>
            )}
             <p className="text-xs text-center pt-4 text-muted-foreground">
              Coming Soon: A powerful, timeline-based interface for multi-track video editing.
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
