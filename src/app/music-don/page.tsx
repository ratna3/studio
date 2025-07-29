
// src/app/music-don/page.tsx
'use client';

import {useState, useRef, useEffect, MouseEvent as ReactMouseEvent, useCallback} from 'react';
import {Header} from '@/components/layout/Header';
import {Footer} from '@/components/layout/Footer';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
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
  Upload,
  Download,
  SlidersHorizontal,
  Waves,
  Music4
} from 'lucide-react';
import {useToast} from '@/hooks/use-toast';
import { musicGeneration } from '@/ai/flows/music-generation';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';
import { SnakeLoader } from '@/components/common/SnakeLoader';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { autotuneClip } from '@/ai/flows/autotune';

interface Clip {
  id: string;
  start: number;
  end: number;
  url: string;
  prompt?: string;
  name: string;
  buffer?: AudioBuffer;
}
interface Track {
  id: number;
  name: string;
  clips: Clip[];
  volume: number;
  isMuted: boolean;
  isSolo: boolean;
}

const musicalKeys = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const musicalScales = ['Major', 'Minor', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Locrian'];

const PIXELS_PER_SECOND = 50;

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
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  
  const timelineRef = useRef<HTMLDivElement>(null);
  const [isTrimming, setIsTrimming] = useState<{clipId: string, handle: 'start' | 'end'} | null>(null);
  const [dragStartX, setDragStartX] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(60);
  const playheadRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number>();
  const playingSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const playbackStartTimeRef = useRef(0);
  const pauseTimeRef = useRef(0);
  const visualizerCanvasRef = useRef<HTMLCanvasElement>(null);

  const [autotuneKey, setAutotuneKey] = useState('C');
  const [autotuneScale, setAutotuneScale] = useState('Major');


  const drawVisualizer = useCallback(() => {
    animationFrameRef.current = requestAnimationFrame(drawVisualizer);
    if (!analyserRef.current || !visualizerCanvasRef.current) return;
    
    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyserRef.current.getByteTimeDomainData(dataArray);

    const canvas = visualizerCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const primaryColorStr = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();
    const accentColorStr = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();

    const parseHsl = (hslStr: string): number[] => {
        const result = hslStr.match(/(\d+(\.\d+)?)/g);
        if (result) {
          return result.map(Number);
        }
        return [0, 0, 0];
    }

    const primaryColor = parseHsl(primaryColorStr);
    const accentColor = parseHsl(accentColorStr);

    const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
    gradient.addColorStop(0, `hsl(${primaryColor[0]}, ${primaryColor[1]}%, ${primaryColor[2]}%)`);
    gradient.addColorStop(1, `hsl(${accentColor[0]}, ${accentColor[1]}%, ${accentColor[2]}%)`);
    
    ctx.lineWidth = 3;
    ctx.strokeStyle = gradient;
    ctx.shadowBlur = 10;
    ctx.shadowColor = `hsl(${primaryColor[0]}, ${primaryColor[1]}%, 50%)`;

    ctx.beginPath();
    const sliceWidth = canvas.width * 1.0 / bufferLength;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = v * canvas.height / 2;

        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }

        x += sliceWidth;
    }

    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();

  }, []);
  
  useEffect(() => {
    const context = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioContextRef.current = context;
    masterGainRef.current = context.createGain();
    
    analyserRef.current = context.createAnalyser();
    analyserRef.current.fftSize = 2048;

    masterGainRef.current.connect(analyserRef.current);
    analyserRef.current.connect(context.destination);
    
    animationFrameRef.current = requestAnimationFrame(drawVisualizer);

    return () => {
        context.close();
        if(animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
        }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadAudioToBuffer = async (url: string): Promise<AudioBuffer | undefined> => {
    if (!audioContextRef.current) return;
    try {
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await audioContextRef.current.decodeAudioData(arrayBuffer);
        return audioBuffer;
    } catch (e) {
        console.error("Failed to load audio data", e);
        toast({ variant: 'destructive', title: "Audio Load Error", description: "Could not load one of the audio clips."});
    }
  };

  const addClipToTrack = async (clipData: Omit<Clip, 'id' | 'buffer' | 'end'>, trackId: number) => {
    const audioBuffer = await loadAudioToBuffer(clipData.url);
    if (!audioBuffer) return;
    
    const newClip: Clip = {
        ...clipData,
        id: `${Date.now()}-${Math.random()}`,
        end: clipData.start + audioBuffer.duration,
        buffer: audioBuffer,
    };
    
    setTracks(prevTracks => prevTracks.map(track => {
        if(track.id === trackId) {
            return { ...track, clips: [...track.clips, newClip]};
        }
        return track;
    }));

    if (newClip.end > totalDuration) {
        setTotalDuration(Math.ceil(newClip.end));
    }
  }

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
        await addClipToTrack({
          url: result.media,
          prompt: prompt,
          name: prompt,
          start: 0,
        }, activeTrackId);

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
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      toast({ title: 'Recording stopped.' });
    } else {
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
          
          addClipToTrack({
            url: audioUrl,
            name: `Recording ${new Date().toLocaleTimeString()}`,
            start: 0,
          }, activeTrackId);
          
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

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
        const url = URL.createObjectURL(file);
        await addClipToTrack({
            url: url,
            name: file.name,
            start: 0,
        }, activeTrackId);
        toast({ title: "File Uploaded", description: `${file.name} has been added to the timeline.`});
    }
  }

   const handleExport = async () => {
    if (!audioContextRef.current) {
        toast({ variant: "destructive", title: "Audio engine not ready" });
        return;
    }
    setLoading(true);
    toast({ title: "Exporting project..." });

    try {
        const maxDuration = tracks.reduce((max, track) => {
            const trackMax = track.clips.reduce((clipMax, clip) => Math.max(clipMax, clip.end), 0);
            return Math.max(max, trackMax);
        }, 0);

        if (maxDuration === 0) {
            toast({ variant: "destructive", title: "Project is empty" });
            setLoading(false);
            return;
        }

        const offlineCtx = new OfflineAudioContext(
            audioContextRef.current.destination.channelCount,
            Math.ceil(audioContextRef.current.sampleRate * maxDuration),
            audioContextRef.current.sampleRate
        );
        
        const masterGain = offlineCtx.createGain();
        masterGain.connect(offlineCtx.destination);


        tracks.forEach(track => {
            if (track.isMuted) return;

            const trackGainNode = offlineCtx.createGain();
            trackGainNode.gain.value = track.volume / 100;
            trackGainNode.connect(masterGain);

            track.clips.forEach(clip => {
                if(clip.buffer) {
                    const source = offlineCtx.createBufferSource();
                    source.buffer = clip.buffer;
                    
                    const clipStart = clip.start;
                    const clipDuration = clip.end - clip.start;

                    source.connect(trackGainNode);
                    source.start(clipStart, 0, clipDuration);
                }
            });
        });

        const renderedBuffer = await offlineCtx.startRendering();
        const wav = bufferToWav(renderedBuffer);
        const blob = new Blob([new DataView(wav)], { type: 'audio/wav' });
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'don-ai-music-export.wav';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        toast({ title: "Export complete!", description: "Your project has been downloaded as a WAV file." });

    } catch (e) {
        console.error("Export failed", e);
        toast({ variant: "destructive", title: "Export Failed", description: "An error occurred while exporting your project." });
    } finally {
        setLoading(false);
    }
  };

  const bufferToWav = (buffer: AudioBuffer) => {
    const numOfChan = buffer.numberOfChannels,
          length = buffer.length * numOfChan * 2 + 44,
          wavBuffer = new ArrayBuffer(length),
          view = new DataView(wavBuffer),
          channels = [],
          sampleRate = buffer.sampleRate;

    let offset = 0,
        pos = 0;

    setUint32(0x46464952);                         // "RIFF"
    setUint32(length - 8);                         // file length - 8
    setUint32(0x45564157);                         // "WAVE"
    setUint32(0x20746d66);                         // "fmt " chunk
    setUint32(16);                                 // length = 16
    setUint16(1);                                  // PCM (uncompressed)
    setUint16(numOfChan);
    setUint32(sampleRate);
    setUint32(sampleRate * 2 * numOfChan);         // avg. bytes/sec
    setUint16(numOfChan * 2);                      // block-align
    setUint16(16);                                 // 16-bit
    setUint32(0x61746164);                         // "data" - chunk
    setUint32(length - pos - 4);                   // chunk length

    function setUint16(data: number) {
      view.setUint16(pos, data, true);
      pos += 2;
    }

    function setUint32(data: number) {
      view.setUint32(pos, data, true);
      pos += 4;
    }

    for(let i = 0; i < buffer.numberOfChannels; i++) {
        channels.push(buffer.getChannelData(i));
    }

    while(pos < length) {
      for(let i = 0; i < numOfChan; i++) {
        let sample = Math.max(-1, Math.min(1, channels[i][offset]));
        sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0;
        view.setInt16(pos, sample, true);
        pos += 2;
      }
      offset++
    }
    
    return wavBuffer;
  }
  
  const handleTrimMouseDown = (e: ReactMouseEvent, clipId: string, handle: 'start' | 'end') => {
      e.stopPropagation();
      setIsTrimming({ clipId, handle });
      setDragStartX(e.clientX);
  };
  
  const handleTimelineMouseMove = (e: ReactMouseEvent) => {
    if (!isTrimming || !timelineRef.current) return;
    
    const dx = e.clientX - dragStartX;
    const dSeconds = dx / PIXELS_PER_SECOND;
    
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
              newClip.end = Math.min(totalDuration, clip.end + dSeconds);
              if(newClip.end <= newClip.start) newClip.end = newClip.start + 0.1;
            }
            return newClip;
          }
          return clip;
        })
      }))
    );
  };

  const handleTimelineMouseUp = () => {
      setIsTrimming(null);
  };
  
  const updatePlayhead = useCallback(() => {
    if (!isPlaying) {
      if(animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      return;
    };

    if (audioContextRef.current) {
        const elapsedTime = audioContextRef.current.currentTime - playbackStartTimeRef.current;
        const newCurrentTime = pauseTimeRef.current + elapsedTime;
        setCurrentTime(newCurrentTime);

        if (playheadRef.current) {
            playheadRef.current.style.left = `${newCurrentTime * PIXELS_PER_SECOND}px`;
        }
    }
    animationFrameRef.current = requestAnimationFrame(updatePlayhead);
  }, [isPlaying]);


  const handlePlay = () => {
    if (isPlaying || !audioContextRef.current) return;
    
    audioContextRef.current.resume();
    setIsPlaying(true);
    playbackStartTimeRef.current = audioContextRef.current.currentTime;

    const soloTrack = tracks.find(t => t.isSolo);
    const tracksToPlay = soloTrack ? [soloTrack] : tracks.filter(t => !t.isMuted);

    tracksToPlay.forEach(track => {
      track.clips.forEach(clip => {
        if (clip.buffer && clip.end > pauseTimeRef.current) {
          const source = audioContextRef.current!.createBufferSource();
          source.buffer = clip.buffer;
          
          const trackGainNode = audioContextRef.current!.createGain();
          trackGainNode.gain.value = track.volume / 100;
          trackGainNode.connect(masterGainRef.current!);
          source.connect(trackGainNode);
          
          const offset = Math.max(0, pauseTimeRef.current - clip.start);
          const when = clip.start - pauseTimeRef.current;
          
          source.start(Math.max(0, when), offset);
          playingSourcesRef.current.push(source);
        }
      });
    });

    animationFrameRef.current = requestAnimationFrame(updatePlayhead);
  };
  
  const handlePause = () => {
    if (!isPlaying || !audioContextRef.current) return;
    
    setIsPlaying(false);
    pauseTimeRef.current += audioContextRef.current.currentTime - playbackStartTimeRef.current;
    
    playingSourcesRef.current.forEach(source => source.stop());
    playingSourcesRef.current = [];

    if(animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
    }
  };

  const handleRewind = () => {
    const newTime = Math.max(0, currentTime - 5);
    setCurrentTime(newTime);
    pauseTimeRef.current = newTime;
    if (playheadRef.current) {
      playheadRef.current.style.left = `${newTime * PIXELS_PER_SECOND}px`;
    }
  };

  const handleFastForward = () => {
    const newTime = Math.min(totalDuration, currentTime + 5);
    setCurrentTime(newTime);
    pauseTimeRef.current = newTime;
     if (playheadRef.current) {
      playheadRef.current.style.left = `${newTime * PIXELS_PER_SECOND}px`;
    }
  };

  const formatTime = (timeInSeconds: number) => {
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    const milliseconds = Math.floor((timeInSeconds * 1000) % 1000);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}:${milliseconds.toString().padStart(3, '0')}`;
  }

  const handleApplyAutotune = async () => {
    if (!selectedClipId) {
      toast({ variant: 'destructive', title: 'No clip selected', description: 'Please select a clip to autotune.' });
      return;
    }

    let trackOfClip: Track | undefined;
    let clipToTune: Clip | undefined;

    for (const track of tracks) {
        const foundClip = track.clips.find(c => c.id === selectedClipId);
        if (foundClip) {
            trackOfClip = track;
            clipToTune = foundClip;
            break;
        }
    }

    if (!clipToTune || !trackOfClip) return;

    setLoading(true);
    toast({ title: 'Applying AI Auto-Tune...', description: 'This may take a moment.' });

    try {
        const result = await autotuneClip({
            audioDataUri: clipToTune.url,
            key: autotuneKey,
            scale: autotuneScale,
        });

        if (result.media) {
            const newBuffer = await loadAudioToBuffer(result.media);
            if (!newBuffer) throw new Error("Failed to load tuned audio");

            const newClip: Clip = {
                ...clipToTune,
                url: result.media,
                buffer: newBuffer,
                name: `${clipToTune.name} (Tuned)`,
            };

            setTracks(prevTracks => prevTracks.map(t => {
                if (t.id === trackOfClip!.id) {
                    return { ...t, clips: t.clips.map(c => c.id === selectedClipId ? newClip : c) };
                }
                return t;
            }));

            toast({ title: 'Auto-Tune Applied!', description: `Clip has been tuned to ${autotuneKey} ${autotuneScale}.` });
        }
    } catch (e) {
        console.error("Failed to apply autotune", e);
        toast({ variant: 'destructive', title: 'Auto-Tune Failed', description: 'Could not process the audio clip.' });
    } finally {
        setLoading(false);
    }
  };


  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <Header />
      <main className="flex-grow flex flex-col p-4 gap-4 pt-24" onMouseMove={handleTimelineMouseMove} onMouseUp={handleTimelineMouseUp} onMouseLeave={handleTimelineMouseUp}>
        <Card className="bg-card/80">
          <CardContent className="p-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="audio/*" />
              <Button variant="ghost" size="icon" title="Upload Audio" onClick={handleUploadClick}><Upload/></Button>
              <Button variant="ghost" size="icon" title="Export Project" onClick={handleExport} disabled={loading}><Download/></Button>
              <Button variant="ghost" size="icon" title="Cut"><Scissors/></Button>
              <Button variant="ghost" size="icon" title="Record Audio" onClick={handleToggleRecording} className={cn(isRecording && "text-destructive")}>
                {isRecording ? <StopCircle /> : <Mic/>}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={handleRewind}><Rewind /></Button>
              <Button variant="ghost" size="icon" className="w-12 h-12 bg-primary/20 text-primary hover:bg-primary/30" onClick={isPlaying ? handlePause : handlePlay}>
                {isPlaying ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8" />}
              </Button>
              <Button variant="ghost" size="icon" onClick={handleFastForward}><FastForward /></Button>
            </div>
            <div className="text-2xl font-mono w-40 text-center">{formatTime(currentTime)}</div>
          </CardContent>
        </Card>

        <div className="flex-grow flex gap-4">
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
                        <Button size="sm" variant={track.isMuted ? 'destructive' : 'outline'} onClick={(e) => { e.stopPropagation(); setTracks(tracks.map(t => t.id === track.id ? {...t, isMuted: !t.isMuted} : t))}}>M</Button>
                        <Button size="sm" variant={track.isSolo ? 'accent' : 'outline'} onClick={(e) => { e.stopPropagation(); setTracks(tracks.map(t => t.id === track.id ? {...t, isSolo: !t.isSolo} : t))}}>S</Button>
                        <Volume2 className="text-muted-foreground" />
                        <Slider value={[track.volume]} onValueChange={(v) => setTracks(tracks.map(t => t.id === track.id ? {...t, volume: v[0]} : t))} max={100} step={1} className="w-full" />
                    </div>
                </Card>
            ))}
             <Button variant="outline" className="w-full mt-2" onClick={() => setTracks(prev => [...prev, {id: Date.now(), name: `Track ${prev.length + 1}`, clips: [], volume: 80, isMuted: false, isSolo: false}])}><Plus className="mr-2"/> Add Track</Button>
          </div>

          <Card className="flex-grow bg-card/50 p-2 overflow-x-auto">
             <div ref={timelineRef} className="relative" style={{width: `${totalDuration * PIXELS_PER_SECOND}px`}}>
                <div className="h-6 flex items-center border-b border-border">
                  {Array.from({ length: Math.ceil(totalDuration / 5) }).map((_, i) => (
                    <div key={i} className="text-xs text-muted-foreground text-left border-l border-border/50 pl-1" style={{ width: `${PIXELS_PER_SECOND * 5}px`}}>
                      {i * 5}s
                    </div>
                  ))}
                </div>
                <div ref={playheadRef} className="absolute top-6 bottom-0 w-0.5 bg-red-500 z-20" style={{ left: '0px' }} />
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
                           className={cn("absolute h-full bg-primary/50 border border-primary rounded-md p-2 overflow-hidden flex items-center group cursor-pointer", selectedClipId === clip.id && "ring-2 ring-accent")}
                           style={{
                              left: `${clip.start * PIXELS_PER_SECOND}px`,
                              width: `${(clip.end - clip.start) * PIXELS_PER_SECOND}px`
                           }}
                           onClick={(e) => {e.stopPropagation(); setSelectedClipId(clip.id)}}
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

        <div className="grid grid-cols-2 gap-4">
            <Card className="bg-card/80">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg"><Music4 /> AI Auto-Tune</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label>Key</Label>
                             <Select value={autotuneKey} onValueChange={setAutotuneKey}>
                                <SelectTrigger><SelectValue/></SelectTrigger>
                                <SelectContent>
                                    {musicalKeys.map(k => <SelectItem key={k} value={k}>{k}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>Scale</Label>
                            <Select value={autotuneScale} onValueChange={setAutotuneScale}>
                                <SelectTrigger><SelectValue/></SelectTrigger>
                                <SelectContent>
                                    {musicalScales.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <Button className="w-full" onClick={handleApplyAutotune} disabled={!selectedClipId || loading}>
                        {loading ? <SnakeLoader/> : 'Apply to Selected Clip'}
                    </Button>
                    <p className="text-xs text-muted-foreground text-center">Select a clip on the timeline to apply AI-powered pitch correction.</p>
                </CardContent>
            </Card>
            <Card className="bg-card/80">
               <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg"><Waves/> Audio Visualizer</CardTitle>
               </CardHeader>
              <CardContent className="p-4 flex justify-center items-center h-48">
                <canvas ref={visualizerCanvasRef} width="600" height="150" />
              </CardContent>
            </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
