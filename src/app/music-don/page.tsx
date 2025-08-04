
// src/app/music-don/page.tsx
'use client';

import {useState, useRef, useEffect, MouseEvent as ReactMouseEvent, useCallback} from 'react';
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
  Music4,
  Trash2,
  VolumeX,
  Headphones,
  Undo2,
  Redo2,
} from 'lucide-react';
import {useToast} from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { autotuneClip } from '@/ai/flows/autotune';
import { AuthGuard } from '@/components/layout/AuthGuard';
import { useAuth } from '@/hooks/useAuth';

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

interface EditorState {
  tracks: Track[];
  totalDuration: number;
}

interface ContextMenuState {
    visible: boolean;
    x: number;
    y: number;
    clipId: string | null;
}


const musicalKeys = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const musicalScales = ['Major', 'Minor', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Locrian'];

const PIXELS_PER_SECOND = 50;

function MusicDonContent() {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const {toast} = useToast();
  const { uid } = useAuth();
  
  const [_tracks, _setTracks] = useState<Track[]>([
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
  const [_totalDuration, _setTotalDuration] = useState(60);

  const [activeTrackId, setActiveTrackId] = useState(1);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<'move' | 'trim' | 'cut'>('move');
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  
  const timelineRef = useRef<HTMLDivElement>(null);
  const [isTrimming, setIsTrimming] = useState<{clipId: string, handle: 'start' | 'end'} | null>(null);
  const [isMoving, setIsMoving] = useState<{clipId: string, trackId: number, startX: number, originalStart: number} | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const animationFrameRef = useRef<number>();
  const playingSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  
  const playbackStartTimeRef = useRef(0);
  const lastPauseTimeRef = useRef(0);

  const [autotuneKey, setAutotuneKey] = useState('C');
  const [autotuneScale, setAutotuneScale] = useState('Major');
  const [isRenamingTrackId, setIsRenamingTrackId] = useState<number | null>(null);

  const [eq, setEq] = useState({ bass: 0, mid: 0, treble: 0 });
  const bassFilterRef = useRef<BiquadFilterNode | null>(null);
  const midFilterRef = useRef<BiquadFilterNode | null>(null);
  const trebleFilterRef = useRef<BiquadFilterNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const visualizerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  
  const [history, setHistory] = useState<EditorState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0, clipId: null });
  
  const tracks = _tracks;
  const totalDuration = _totalDuration;

  const setTracks = (updater: (prevTracks: Track[]) => Track[]) => {
      _setTracks(updater);
  };
  
  const setTotalDuration = (updater: (prevDuration: number) => number) => {
    _setTotalDuration(updater);
  };

  const getCurrentState = useCallback((): EditorState => {
    const tracksWithoutBuffers = tracks.map(track => ({
      ...track,
      clips: track.clips.map(({ buffer, ...clip }) => clip)
    }));
    return {
      tracks: JSON.parse(JSON.stringify(tracksWithoutBuffers)),
      totalDuration
    };
  }, [tracks, totalDuration]);

  const recordHistory = useCallback(() => {
    const newState = getCurrentState();
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newState);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [getCurrentState, history, historyIndex]);

  const restoreState = useCallback(async (state: EditorState) => {
    const tracksWithBuffers = await Promise.all(state.tracks.map(async (track) => {
      const clipsWithBuffers = await Promise.all(track.clips.map(async (clip) => {
        const existingClip = tracks.find(t => t.id === track.id)?.clips.find(c => c.id === clip.id);
        if (existingClip?.buffer) {
          return { ...clip, buffer: existingClip.buffer };
        }
        const buffer = await loadAudioToBuffer(clip.url);
        return { ...clip, buffer };
      }));
      return { ...track, clips: clipsWithBuffers };
    }));

    _setTracks(() => tracksWithBuffers);
    _setTotalDuration(() => state.totalDuration);
  }, [tracks]);

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      restoreState(history[newIndex]);
    }
  }, [history, historyIndex, restoreState]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      restoreState(history[newIndex]);
    }
  }, [history, historyIndex, restoreState]);


  useEffect(() => {
    const context = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioContextRef.current = context;
    masterGainRef.current = context.createGain();

    bassFilterRef.current = context.createBiquadFilter();
    bassFilterRef.current.type = 'lowshelf';
    bassFilterRef.current.frequency.value = 250;

    midFilterRef.current = context.createBiquadFilter();
    midFilterRef.current.type = 'peaking';
    midFilterRef.current.frequency.value = 1000;
    midFilterRef.current.Q.value = 1;

    trebleFilterRef.current = context.createBiquadFilter();
    trebleFilterRef.current.type = 'highshelf';
    trebleFilterRef.current.frequency.value = 4000;
    
    analyserRef.current = context.createAnalyser();
    analyserRef.current.fftSize = 2048;

    masterGainRef.current.connect(bassFilterRef.current);
    bassFilterRef.current.connect(midFilterRef.current);
    midFilterRef.current.connect(trebleFilterRef.current);
    trebleFilterRef.current.connect(analyserRef.current);
    analyserRef.current.connect(context.destination);
    
    const handleKeyDown = (e: KeyboardEvent) => {
        if((e.key === 'Delete' || e.key === 'Backspace') && selectedClipId) {
            handleDeleteClip(selectedClipId);
        }
        if (e.ctrlKey || e.metaKey) {
          if (e.key === 'z') {
            e.preventDefault();
            handleUndo();
          } else if (e.key === 'y' || (e.key === 'z' && e.shiftKey)) {
            e.preventDefault();
            handleRedo();
          }
        }
    }
    window.addEventListener('keydown', handleKeyDown);

    const handleClick = () => {
        if (contextMenu.visible) {
            setContextMenu({ ...contextMenu, visible: false });
        }
    }
    window.addEventListener('click', handleClick);

    recordHistory();

    return () => {
        context.close();
        if(animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
        }
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('click', handleClick);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const handleEqChange = (band: 'bass' | 'mid' | 'treble', value: number) => {
    setEq(prev => ({ ...prev, [band]: value }));
    if (band === 'bass' && bassFilterRef.current) {
        bassFilterRef.current.gain.value = value;
    } else if (band === 'mid' && midFilterRef.current) {
        midFilterRef.current.gain.value = value;
    } else if (band === 'treble' && trebleFilterRef.current) {
        trebleFilterRef.current.gain.value = value;
    }
  };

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
        setTotalDuration(Math.ceil(newClip.end) + 20);
    }
    recordHistory();
  }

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
            start: currentTime,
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

        const bass = offlineCtx.createBiquadFilter();
        bass.type = 'lowshelf';
        bass.frequency.value = 250;
        bass.gain.value = eq.bass;

        const mid = offlineCtx.createBiquadFilter();
        mid.type = 'peaking';
        mid.frequency.value = 1000;
        mid.Q.value = 1;
        mid.gain.value = eq.mid;

        const treble = offlineCtx.createBiquadFilter();
        treble.type = 'highshelf';
        treble.frequency.value = 4000;
        treble.gain.value = eq.treble;

        masterGain.connect(bass);
        bass.connect(mid);
        mid.connect(treble);
        treble.connect(offlineCtx.destination);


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

    let pos = 0;

    const setUint16 = (data: number) => {
      view.setUint16(pos, data, true);
      pos += 2;
    }

    const setUint32 = (data: number) => {
      view.setUint32(pos, data, true);
      pos += 4;
    }

    setUint32(0x46464952); // "RIFF"
    setUint32(length - 8); // file length - 8
    setUint32(0x45564157); // "WAVE"
    setUint32(0x20746d66); // "fmt " chunk
    setUint32(16); // length = 16
    setUint16(1); // PCM (uncompressed)
    setUint16(numOfChan);
    setUint32(sampleRate);
    setUint32(sampleRate * 2 * numOfChan); // avg. bytes/sec
    setUint16(numOfChan * 2); // block-align
    setUint16(16); // 16-bit
    setUint32(0x61746164); // "data" - chunk
    setUint32(length - pos - 4); // chunk length

    for(let i = 0; i < buffer.numberOfChannels; i++) {
        channels.push(buffer.getChannelData(i));
    }

    let offset = 0;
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
  
  const handleClipMouseDown = (e: ReactMouseEvent, clipId: string, trackId: number) => {
    e.stopPropagation();
    setSelectedClipId(clipId);
    
    if(activeTool === 'move') {
        const clip = tracks.find(t => t.id === trackId)?.clips.find(c => c.id === clipId);
        if(clip) {
            setIsMoving({ clipId, trackId, startX: e.clientX, originalStart: clip.start });
        }
    }
  }

    const handleClipContextMenu = (e: ReactMouseEvent, clipId: string) => {
        e.preventDefault();
        e.stopPropagation();
        setSelectedClipId(clipId);
        setContextMenu({ visible: true, x: e.clientX, y: e.clientY, clipId });
    };

  const handleTrimMouseDown = (e: ReactMouseEvent, clipId: string, handle: 'start' | 'end') => {
      e.stopPropagation();
      setActiveTool('trim');
      setIsTrimming({ clipId, handle });
  };
  
  const handleTimelineMouseMove = (e: ReactMouseEvent) => {
    if (!timelineRef.current) return;
    const timelineRect = timelineRef.current.getBoundingClientRect();
    const mouseX = e.clientX - timelineRect.left;

    if (isTrimming) {
      const newTime = mouseX / PIXELS_PER_SECOND;
      setTracks(currentTracks =>
        currentTracks.map(track => ({
          ...track,
          clips: track.clips.map(clip => {
            if (clip.id === isTrimming.clipId) {
              const newClip = { ...clip };
              if (isTrimming.handle === 'start') {
                const originalEnd = newClip.end;
                newClip.start = Math.max(0, newTime);
                if (newClip.start >= originalEnd) newClip.start = originalEnd - 0.1;
              } else {
                newClip.end = Math.max(newClip.start + 0.1, newTime);
              }
              return newClip;
            }
            return clip;
          }),
        }))
      );
    } else if (isMoving) {
      const dx = e.clientX - isMoving.startX;
      const dSeconds = dx / PIXELS_PER_SECOND;
      setTracks(currentTracks =>
        currentTracks.map(track => {
          if (track.id === isMoving.trackId) {
            return {
              ...track,
              clips: track.clips.map(clip => {
                if (clip.id === isMoving.clipId) {
                  const duration = clip.end - clip.start;
                  const newStart = Math.max(0, isMoving.originalStart + dSeconds);
                  return { ...clip, start: newStart, end: newStart + duration };
                }
                return clip;
              }),
            };
          }
          return track;
        })
      );
    }
  };

  const handleTimelineMouseUp = () => {
    if (isTrimming || isMoving) {
      if (isMoving) {
        const { clipId, trackId } = isMoving;
        const track = tracks.find(t => t.id === trackId);
        const clip = track?.clips.find(c => c.id === clipId);
        if (clip && clip.end > totalDuration) {
          setTotalDuration(Math.ceil(clip.end) + 20);
        }
      }
      recordHistory();
    }
    setIsTrimming(null);
    setIsMoving(null);
    setActiveTool('move');
  };

  const handleDeleteClip = (clipId: string | null) => {
    if (!clipId) return;
    setTracks(prev => prev.map(track => ({
        ...track,
        clips: track.clips.filter(clip => clip.id !== clipId)
    })));
    setSelectedClipId(null);
    toast({title: "Clip Deleted"});
    recordHistory();
  }

  const handleSplitClip = (e: ReactMouseEvent, clipId: string) => {
    if(activeTool !== 'cut' || !timelineRef.current) return;
    
    const timelineRect = timelineRef.current.getBoundingClientRect();
    const splitTime = (e.clientX - timelineRect.left + timelineRef.current.scrollLeft) / PIXELS_PER_SECOND;

    let clipToSplit: Clip | undefined;
    let trackOfClip: Track | undefined;
    
    for(const track of tracks) {
        const clip = track.clips.find(c => c.id === clipId);
        if(clip) {
            clipToSplit = clip;
            trackOfClip = track;
            break;
        }
    }

    if(!clipToSplit || !trackOfClip || splitTime <= clipToSplit.start || splitTime >= clipToSplit.end) {
        return;
    }

    const firstPart = {...clipToSplit, end: splitTime};
    const secondPart = {
        ...clipToSplit,
        id: `${Date.now()}-${Math.random()}`,
        start: splitTime,
    };
    
    setTracks(prev => prev.map(t => {
        if(t.id === trackOfClip!.id) {
            return {
                ...t,
                clips: [...t.clips.filter(c => c.id !== clipId), firstPart, secondPart]
            }
        }
        return t;
    }));
    toast({ title: 'Clip Split' });
    recordHistory();
  }

  const handleDeleteTrack = (trackId: number) => {
      setTracks(prev => prev.filter(t => t.id !== trackId));
      if (activeTrackId === trackId) {
          setActiveTrackId(tracks[0]?.id || 0);
      }
      toast({title: "Track Deleted"});
      recordHistory();
  }

  const handleRenameTrack = (trackId: number, newName: string) => {
      setTracks(prev => prev.map(t => t.id === trackId ? {...t, name: newName} : t));
      setIsRenamingTrackId(null);
      recordHistory();
  }

  const drawVisualizer = useCallback(() => {
    if (!analyserRef.current || !visualizerCanvasRef.current || !isPlaying) return;

    const analyser = analyserRef.current;
    const canvas = visualizerCanvasRef.current;
    const canvasCtx = canvas.getContext('2d');
    if (!canvasCtx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
        if (!animationFrameRef.current) return; // Stop drawing if playback stopped
        
        analyser.getByteTimeDomainData(dataArray);

        canvasCtx.fillStyle = 'hsl(var(--card))';
        canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
        canvasCtx.lineWidth = 2;
        canvasCtx.strokeStyle = 'hsl(var(--primary))';
        canvasCtx.beginPath();

        const sliceWidth = canvas.width * 1.0 / bufferLength;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
            const v = dataArray[i] / 128.0;
            const y = v * canvas.height / 2;

            if (i === 0) {
                canvasCtx.moveTo(x, y);
            } else {
                canvasCtx.lineTo(x, y);
            }
            x += sliceWidth;
        }

        canvasCtx.lineTo(canvas.width, canvas.height / 2);
        canvasCtx.stroke();
        
        animationFrameRef.current = requestAnimationFrame(draw);
    };

    draw();
  }, [isPlaying]);

  const stopPlayback = useCallback(() => {
    if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = undefined;
    }
    playingSourcesRef.current.forEach(source => {
      try {
        source.stop(0);
      } catch (e) {
        // Ignore errors from stopping already stopped sources
      }
    });
    playingSourcesRef.current = [];
    lastPauseTimeRef.current = currentTime;
  }, [currentTime]);

  const startPlayback = useCallback(() => {
    if (!audioContextRef.current || !masterGainRef.current) return;
    
    const context = audioContextRef.current;
    if (context.state === 'suspended') {
      context.resume();
    }
    
    stopPlayback();

    const soloTrack = tracks.find(t => t.isSolo);
    const tracksToPlay = soloTrack ? [soloTrack] : tracks.filter(t => !t.isMuted);

    const newSources: AudioBufferSourceNode[] = [];
    
    tracksToPlay.forEach(track => {
        const trackGainNode = context.createGain();
        trackGainNode.gain.value = track.volume / 100;
        trackGainNode.connect(masterGainRef.current!);

        track.clips.forEach(clip => {
            if (clip.buffer && clip.end > currentTime) {
                const source = context.createBufferSource();
                source.buffer = clip.buffer;
                source.connect(trackGainNode);

                const offset = Math.max(0, currentTime - clip.start);
                const duration = clip.end - (clip.start + offset);
                
                if (duration > 0) {
                    source.start(0, offset, duration);
                    newSources.push(source);
                }
            }
        });
    });

    playingSourcesRef.current = newSources;
    playbackStartTimeRef.current = context.currentTime;
    lastPauseTimeRef.current = currentTime;

    const animate = () => {
        if (!audioContextRef.current) return;
        const elapsedTime = audioContextRef.current.currentTime - playbackStartTimeRef.current;
        const newCurrentTime = lastPauseTimeRef.current + elapsedTime;
        
        if (newCurrentTime >= totalDuration) {
            setIsPlaying(false);
            setCurrentTime(0);
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
                animationFrameRef.current = undefined;
            }
            return;
        }

        setCurrentTime(newCurrentTime);
        animationFrameRef.current = requestAnimationFrame(animate);
    };
    
    animate();
    drawVisualizer();

  }, [tracks, currentTime, totalDuration, stopPlayback, drawVisualizer]);
  
  const handlePlayPause = () => {
    setIsPlaying(prev => !prev);
  }

  useEffect(() => {
    if(isPlaying) {
      startPlayback();
    } else {
      stopPlayback();
    }
  }, [isPlaying, startPlayback, stopPlayback]);

  const handleSeek = (newTime: number) => {
    const clampedTime = Math.max(0, Math.min(newTime, totalDuration));
    if (isPlaying) {
        setIsPlaying(false);
    }
    setCurrentTime(clampedTime);
    lastPauseTimeRef.current = clampedTime; // Update pause time on seek
    if(isPlaying) {
      const timeout = setTimeout(() => setIsPlaying(true), 0);
      return () => clearTimeout(timeout);
    }
  };

  const handleTimelineClick = (e: ReactMouseEvent) => {
    if (!timelineRef.current) return;
    const timelineRect = timelineRef.current.getBoundingClientRect();
    const newTime = (e.clientX - timelineRect.left + timelineRef.current.scrollLeft) / PIXELS_PER_SECOND;
    handleSeek(newTime);
  };

  const handleRewind = () => {
    handleSeek(currentTime - 5);
  };

  const handleFastForward = () => {
    handleSeek(currentTime + 5);
  };

  const handleApplyAutotune = async () => {
    if (!selectedClipId) {
      toast({ variant: 'destructive', title: 'No clip selected', description: 'Please select a clip to autotune.' });
      return;
    }
    if (!uid) {
      toast({ variant: 'destructive', title: 'Not Authenticated', description: 'Please log in to use AI features.' });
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
            userId: uid,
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
            recordHistory();

            toast({ title: 'Auto-Tune Applied!', description: `Clip has been tuned to ${autotuneKey} ${autotuneScale}.` });
        }
    } catch (e: any) {
        console.error("Failed to apply autotune", e);
        toast({ variant: "destructive", title: "Auto-Tune Failed", description: e.message || 'Could not process the audio clip.' });
    } finally {
        setLoading(false);
    }
  };


  return (
    <div className="flex-grow flex flex-col p-4 gap-4 pt-24" onMouseMove={handleTimelineMouseMove} onMouseUp={handleTimelineMouseUp} onMouseLeave={handleTimelineMouseUp}>
        {contextMenu.visible && (
            <div
                style={{ top: contextMenu.y, left: contextMenu.x }}
                className="absolute z-50 bg-card border border-border rounded-md shadow-lg p-1"
            >
                <Button
                    variant="ghost"
                    className="w-full justify-start px-2 py-1 h-auto text-sm"
                    onClick={() => {
                        handleDeleteClip(contextMenu.clipId);
                        setContextMenu({ ...contextMenu, visible: false });
                    }}
                >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Clip
                </Button>
            </div>
        )}
      <Card className="bg-card/80">
        <CardContent className="p-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" title="Undo" onClick={handleUndo} disabled={historyIndex <= 0}><Undo2/></Button>
            <Button variant="ghost" size="icon" title="Redo" onClick={handleRedo} disabled={historyIndex >= history.length - 1}><Redo2/></Button>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="audio/*" />
            <Button variant="ghost" size="icon" title="Upload Audio" onClick={handleUploadClick}><Upload/></Button>
            <Button variant="ghost" size="icon" title="Export Project" onClick={handleExport} disabled={loading}><Download/></Button>
            <Button variant={activeTool === 'cut' ? 'secondary' : 'ghost'} size="icon" title="Cut Tool" onClick={() => setActiveTool('cut')}><Scissors/></Button>
            <Button variant="ghost" size="icon" title="Record Audio" onClick={handleToggleRecording} className={cn(isRecording && "text-destructive")}>
              {isRecording ? <StopCircle /> : <Mic/>}
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={handleRewind}><Rewind /></Button>
            <Button variant="ghost" size="icon" className="w-12 h-12 bg-primary/20 text-primary hover:bg-primary/30" onClick={handlePlayPause}>
              {isPlaying ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8" />}
            </Button>
            <Button variant="ghost" size="icon" onClick={handleFastForward}><FastForward /></Button>
          </div>
          <div className="w-40 text-center">
            <span className="text-2xl font-mono tabular-nums">{new Date(currentTime * 1000).toISOString().substr(14, 5)}</span>
          </div>
        </CardContent>
      </Card>

      <div className="flex-grow flex gap-4">
        <div className="w-72 flex flex-col gap-2">
          {tracks.map((track) => (
              <Card 
                key={track.id}
                className={cn(
                  "p-3 space-y-3 bg-card/80 cursor-pointer relative group border-2 border-transparent",
                  activeTrackId === track.id && "border-primary/80 bg-primary/10"
                )}
                onClick={() => setActiveTrackId(track.id)}
              >
                  <div className="flex items-center justify-between gap-2">
                       {isRenamingTrackId === track.id ? (
                          <input
                              type="text"
                              defaultValue={track.name}
                              onBlur={(e) => handleRenameTrack(track.id, e.target.value)}
                              onKeyDown={(e) => { if(e.key === 'Enter') handleRenameTrack(track.id, e.currentTarget.value) }}
                              autoFocus
                              className="bg-input border-b border-primary outline-none font-bold truncate w-full"
                          />
                      ) : (
                          <p className="font-bold truncate text-sm" onDoubleClick={() => setIsRenamingTrackId(track.id)} title="Double-click to rename">{track.name}</p>
                      )}
                      <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 flex-shrink-0" onClick={() => handleDeleteTrack(track.id)}>
                          <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive"/>
                      </Button>
                  </div>

                  <div className="flex items-center gap-2">
                     <Button 
                        size="icon" 
                        variant="outline" 
                        className={cn("w-8 h-8", track.isMuted && "bg-destructive text-destructive-foreground")}
                        onClick={(e) => { e.stopPropagation(); setTracks(tracks.map(t => t.id === track.id ? {...t, isMuted: !t.isMuted} : t))}}
                        title="Mute"
                      >
                        <VolumeX/>
                      </Button>
                       <Button 
                         size="icon"
                         variant="outline"
                         className={cn("w-8 h-8", track.isSolo && "bg-accent text-accent-foreground")}
                         onClick={(e) => { e.stopPropagation(); setTracks(tracks.map(t => t.id === track.id ? {...t, isSolo: !t.isSolo} : t))}}
                         title="Solo"
                       >
                         <Headphones/>
                       </Button>
                      <Volume2 className="text-muted-foreground flex-shrink-0" />
                      <Slider 
                        value={[track.volume]} 
                        onValueChange={(v) => setTracks(tracks.map(t => t.id === track.id ? {...t, volume: v[0]} : t))} 
                        max={100} 
                        step={1} 
                        className="w-full" 
                      />
                  </div>
              </Card>
          ))}
           <Button variant="outline" className="w-full mt-2" onClick={() => {
               setTracks(prev => [...prev, {id: Date.now(), name: `Track ${prev.length + 1}`, clips: [], volume: 80, isMuted: false, isSolo: false}]);
               recordHistory();
            }}><Plus className="mr-2"/> Add Track</Button>
        </div>

        <Card className="flex-grow bg-card/50 p-2 overflow-x-auto" onDoubleClick={handleTimelineClick}>
           <div ref={timelineRef} className="relative h-full" style={{width: `${totalDuration * PIXELS_PER_SECOND}px`}}>
              <div className="h-6 flex items-center border-b border-border">
                {Array.from({ length: Math.ceil(totalDuration / 5) }).map((_, i) => (
                  <div key={i} className="text-xs text-muted-foreground text-left border-l border-border/50 pl-1" style={{ width: `${PIXELS_PER_SECOND * 5}px`}}>
                    {i * 5}s
                  </div>
                ))}
              </div>
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-20 pointer-events-none"
                style={{ left: `${currentTime * PIXELS_PER_SECOND}px` }}
              />
              <div className="space-y-2 mt-2 h-[calc(100%-3rem)]">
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
                         className={cn("absolute h-full bg-primary/50 border border-primary rounded-md p-2 overflow-hidden flex items-center group", 
                          selectedClipId === clip.id && "ring-2 ring-accent z-10",
                          activeTool === 'move' && 'cursor-move',
                          activeTool === 'cut' && 'cursor-crosshair'
                         )}
                         style={{
                            left: `${clip.start * PIXELS_PER_SECOND}px`,
                            width: `${(clip.end - clip.start) * PIXELS_PER_SECOND}px`
                         }}
                         onMouseDown={(e) => handleClipMouseDown(e, clip.id, track.id)}
                         onClick={(e) => handleSplitClip(e, clip.id)}
                         onContextMenu={(e) => handleClipContextMenu(e, clip.id)}
                      >
                          <div 
                              onMouseDown={(e) => handleTrimMouseDown(e, clip.id, 'start')}
                              className="absolute left-0 top-0 h-full w-2 cursor-ew-resize bg-primary/50 opacity-0 group-hover:opacity-100 z-10"
                          />
                          <p className="text-xs text-primary-foreground truncate pointer-events-none">{clip.name}</p>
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
                                  {musicalKeys.map(key => <SelectItem key={key} value={key}>{key}</SelectItem>)}
                              </SelectContent>
                          </Select>
                      </div>
                      <div>
                          <Label>Scale</Label>
                          <Select value={autotuneScale} onValueChange={setAutotuneScale}>
                              <SelectTrigger><SelectValue/></SelectTrigger>
                              <SelectContent>
                                  {musicalScales.map(scale => <SelectItem key={scale} value={scale}>{scale}</SelectItem>)}
                              </SelectContent>
                          </Select>
                      </div>
                  </div>
                  <Button className="w-full" onClick={handleApplyAutotune} disabled={loading || !selectedClipId}>
                      {loading ? <LoadingSpinner /> : 'Apply AI Auto-Tune'}
                  </Button>
                  <p className="text-xs text-center mt-2 text-muted-foreground">(5 free AI actions per day)</p>
              </CardContent>
          </Card>
          <Card className="bg-card/80">
             <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg"><SlidersHorizontal/> Master Output</CardTitle>
             </CardHeader>
            <CardContent className="p-4 flex gap-4 h-48">
                  <div className="flex-grow">
                      <canvas ref={visualizerCanvasRef} className="w-full h-full bg-card rounded-md"></canvas>
                  </div>
                  <div className="flex justify-around items-center gap-4">
                      <div className="flex flex-col items-center gap-2">
                        <Label>Bass</Label>
                        <Slider
                            orientation="vertical"
                            value={[eq.bass]}
                            onValueChange={(v) => handleEqChange('bass', v[0])}
                            min={-10} max={10} step={1}
                            className="h-32"
                        />
                        <span className="text-xs font-mono">{eq.bass.toFixed(1)} dB</span>
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        <Label>Mid</Label>
                        <Slider
                            orientation="vertical"
                            value={[eq.mid]}
                            onValueChange={(v) => handleEqChange('mid', v[0])}
                            min={-10} max={10} step={1}
                            className="h-32"
                        />
                        <span className="text-xs font-mono">{eq.mid.toFixed(1)} dB</span>
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        <Label>Treble</Label>
                        <Slider
                            orientation="vertical"
                            value={[eq.treble]}
                            onValueChange={(v) => handleEqChange('treble', v[0])}
                            min={-10} max={10} step={1}
                            className="h-32"
                        />
                        <span className="text-xs font-mono">{eq.treble.toFixed(1)} dB</span>
                      </div>
                  </div>
            </CardContent>
          </Card>
      </div>
    </div>
  );
}


export default function MusicDonPage() {
  return (
    <AuthGuard>
      <MusicDonContent />
    </AuthGuard>
  );
}
