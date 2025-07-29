// src/app/music-don/page.tsx
'use client';

import {useState, useRef, useEffect, MouseEvent as ReactMouseEvent} from 'react';
import {Header} from '@/components/layout/Header';
import {Footer} from '@/components/layout/Footer';
import {Button} from '@/components/ui/button';
import {Card, CardContent} from '@/components/ui/card';
import {Textarea} from '@/components/ui/textarea';
import {
  Music,
  Play,
  Pause,
  Rewind,
  FastForward,
  Volume2,
  Mic,
  Scissors,
  Move,
  Plus,
  StopCircle,
} from 'lucide-react';
import {useToast} from '@/hooks/use-toast';
import { musicGeneration } from '@/ai/flows/music-generation';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';
import { SnakeLoader } from '@/components/common/SnakeLoader';

interface Clip {
  id: string;
  start: number;
  end: number;
  url: string;
  prompt?: string;
  name: string;
}
interface Track {
  id: number;
  name: string;
  clips: Clip[];
  volume: number;
  isMuted: boolean;
  isSolo: boolean;
}

export default function MusicDonPage() {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const {toast} = useToast();
  const [tracks, setTracks] = useState<Track[]>([
    {
      id: 1,
      name: 'AI Vocals',
      clips: [],
      volume: 80,
      isMuted: false,
      isSolo: false,
    },
     {
      id: 2,
      name: 'Instrumental',
      clips: [],
      volume: 70,
      isMuted: false,
      isSolo: false,
    },
  ]);
  const [activeTrackId, setActiveTrackId] = useState(1);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  
  const timelineRef = useRef<HTMLDivElement>(null);
  const [isTrimming, setIsTrimming] = useState<{clipId: string, handle: 'start' | 'end'} | null>(null);
  const [dragStartX, setDragStartX] = useState(0);

  const handleGenerateMusic = async () => {
    if (!prompt) {
      toast({
        variant: 'destructive',
        title: 'Prompt is empty',
        description: 'Please describe the audio you want to create.',
      });
      return;
    }

    setLoading(true);

    try {
      const result = await musicGeneration(prompt);
      if (result.media) {
        setTracks((prevTracks) => {
          const newTracks = [...prevTracks];
          const targetTrack = newTracks.find(t => t.id === activeTrackId) || newTracks[0];
          if (targetTrack) {
            const newClip: Clip = {
              id: `${Date.now()}-${Math.random()}`,
              url: result.media,
              prompt: prompt,
              name: prompt,
              start: 0,
              end: 10, // Dummy duration
            };
            targetTrack.clips.push(newClip);
          }
          return newTracks;
        });

        toast({
          title: 'Audio Generated!',
          description: 'Your AI-created audio clip has been added to the timeline.',
        });
        setPrompt('');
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

  const handleToggleRecording = async () => {
    if (isRecording) {
      // Stop recording
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      toast({ title: 'Recording stopped.' });
    } else {
      // Start recording
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorderRef.current = new MediaRecorder(stream);
        audioChunksRef.current = [];

        mediaRecorderRef.current.ondataavailable = (event) => {
          audioChunksRef.current.push(event.data);
        };

        mediaRecorderRef.current.onstop = () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
          const audioUrl = URL.createObjectURL(audioBlob);
          
          setTracks((prevTracks) => {
            const newTracks = [...prevTracks];
            const targetTrack = newTracks.find(t => t.id === activeTrackId) || newTracks[0];
            if (targetTrack) {
              const newClip: Clip = {
                id: `${Date.now()}-${Math.random()}`,
                url: audioUrl,
                name: `Recording ${new Date().toLocaleTimeString()}`,
                start: 0,
                end: 10, // Dummy duration, could be calculated
              };
              targetTrack.clips.push(newClip);
            }
            return newTracks;
          });
          
          // Clean up the stream tracks
          stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorderRef.current.start();
        setIsRecording(true);
        toast({ title: 'Recording started!', description: 'Click the record button again to stop.' });

      } catch (err) {
        console.error("Error starting recording:", err);
        toast({
          variant: 'destructive',
          title: 'Microphone access denied',
          description: 'Please allow microphone access in your browser settings to record audio.',
        });
      }
    }
  };
  
  const timelineWidth = 1000; // pixels
  const totalSeconds = 60;
  const pixelsPerSecond = timelineWidth / totalSeconds;
  
  const handleTrimMouseDown = (e: ReactMouseEvent, clipId: string, handle: 'start' | 'end') => {
      e.stopPropagation();
      setIsTrimming({ clipId, handle });
      setDragStartX(e.clientX);
  };
  
  const handleTimelineMouseMove = (e: ReactMouseEvent) => {
    if (!isTrimming || !timelineRef.current) return;
    
    const dx = e.clientX - dragStartX;
    const dSeconds = dx / pixelsPerSecond;
    
    setTracks(currentTracks => 
      currentTracks.map(track => ({
        ...track,
        clips: track.clips.map(clip => {
          if (clip.id === isTrimming.clipId) {
            const newClip = { ...clip };
            if (isTrimming.handle === 'start') {
              newClip.start = Math.max(0, clip.start + dSeconds);
              if(newClip.start >= newClip.end) newClip.start = newClip.end - 0.1;
            } else {
              newClip.end = Math.min(totalSeconds, clip.end + dSeconds);
              if(newClip.end <= newClip.start) newClip.end = newClip.start + 0.1;
            }
            return newClip;
          }
          return clip;
        })
      }))
    );
    // We don't reset dragStartX here to make updates relative to initial drag point,
    // but a more robust solution would store original clip values on mouseDown
  };

  const handleTimelineMouseUp = () => {
      setIsTrimming(null);
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <Header />
      <main className="flex-grow flex flex-col p-4 gap-4 pt-24" onMouseMove={handleTimelineMouseMove} onMouseUp={handleTimelineMouseUp} onMouseLeave={handleTimelineMouseUp}>
        {/* Toolbar */}
        <Card className="bg-card/80">
          <CardContent className="p-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon"><Move/></Button>
              <Button variant="ghost" size="icon"><Scissors/></Button>
              <Button variant="ghost" size="icon" onClick={handleToggleRecording} className={cn(isRecording && "text-destructive")}>
                {isRecording ? <StopCircle /> : <Mic/>}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon"><Rewind /></Button>
              <Button variant="ghost" size="icon" className="w-12 h-12 bg-primary/20 text-primary hover:bg-primary/30"><Play className="w-8 h-8" /></Button>
              <Button variant="ghost" size="icon"><Pause/></Button>
              <Button variant="ghost" size="icon"><FastForward /></Button>
            </div>
            <div className="text-2xl font-mono">00:00:00</div>
          </CardContent>
        </Card>

        <div className="flex-grow flex gap-4">
          {/* Track List */}
          <div className="w-64 flex flex-col gap-2">
            {tracks.map((track, trackIndex) => (
                <Card 
                  key={track.id}
                  className={cn(
                    "p-2 space-y-2 bg-card/80 cursor-pointer",
                    activeTrackId === track.id && "ring-2 ring-primary"
                  )}
                  onClick={() => setActiveTrackId(track.id)}
                >
                    <p className="font-bold truncate">{track.name}</p>
                    <div className="flex items-center gap-2">
                        <Button size="sm" variant={track.isMuted ? 'destructive' : 'outline'}>M</Button>
                        <Button size="sm" variant={track.isSolo ? 'accent' : 'outline'}>S</Button>
                        <Volume2 className="text-muted-foreground" />
                        <Slider defaultValue={[track.volume]} max={100} step={1} className="w-full" />
                    </div>
                </Card>
            ))}
             <Button variant="outline" className="w-full mt-2"><Plus className="mr-2"/> Add Track</Button>
          </div>

          {/* Timeline */}
          <Card className="flex-grow bg-card/50 p-2 overflow-x-auto">
             <div ref={timelineRef} className="relative" style={{width: `${timelineWidth}px`}}>
                {/* Time Ruler */}
                <div className="h-6 flex items-center border-b border-border">
                  {Array.from({ length: totalSeconds / 5 + 1 }).map((_, i) => (
                    <div key={i} className="text-xs text-muted-foreground w-20 text-left border-l border-border/50 pl-1">
                      {i * 5}s
                    </div>
                  ))}
                </div>
                {/* Tracks Container */}
                <div className="space-y-2 mt-2">
                   {tracks.map(track => (
                    <div 
                      key={track.id}
                      className={cn(
                        "h-16 bg-background/50 rounded-md relative",
                        activeTrackId === track.id && "bg-muted/50"
                      )}
                      onClick={() => setActiveTrackId(track.id)}
                    >
                      {track.clips.map(clip => (
                        <div 
                           key={clip.id}
                           className="absolute h-full bg-primary/50 border border-primary rounded-md p-2 overflow-hidden flex items-center group"
                           style={{
                              left: `${(clip.start / totalSeconds) * timelineWidth}px`,
                              width: `${((clip.end - clip.start) / totalSeconds) * timelineWidth}px`
                           }}
                        >
                            <div 
                                onMouseDown={(e) => handleTrimMouseDown(e, clip.id, 'start')}
                                className="absolute left-0 top-0 h-full w-2 cursor-ew-resize bg-primary/50 opacity-0 group-hover:opacity-100 z-10"
                            />
                            <p className="text-xs text-primary-foreground truncate">{clip.name}</p>
                            <div 
                                onMouseDown={(e) => handleTrimMouseDown(e, clip.id, 'end')}
                                className="absolute right-0 top-0 h-full w-2 cursor-ew-resize bg-primary/50 opacity-0 group-hover:opacity-100 z-10"
                            />
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
            </div>
          </Card>
        </div>

        {/* AI Generation Panel */}
        <Card className="bg-card/80">
          <CardContent className="p-4 space-y-4">
              <Textarea
                id="music-prompt"
                placeholder="e.g., An epic cinematic orchestral piece with a choir..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={3}
                className="bg-background"
              />
              <Button
                onClick={handleGenerateMusic}
                disabled={loading || !prompt}
                className="w-full"
              >
                {loading ? <SnakeLoader /> : <Music />}
                Generate Music
              </Button>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
