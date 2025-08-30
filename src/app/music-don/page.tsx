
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
  Filter,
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

function Knob({ label, value, min, max, onChange, unit = '' }: { label: string, value: number, min: number, max: number, onChange: (value: number) => void, unit?: string }) {
    const rotation = ((value - min) / (max - min)) * 270 - 135;
    const [isDragging, setIsDragging] = useState(false);
    const knobRef = useRef<HTMLDivElement>(null);

    const handleMouseMove = useCallback((e: globalThis.MouseEvent) => {
        if (isDragging && knobRef.current) {
            const rect = knobRef.current.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            const angle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI) + 180;
            
            let newValue;
            // Map angle (0-360) to value (min-max) over a 270 degree arc
            if (angle > 45 && angle < 315) {
              const normalizedAngle = (angle - 45); // now 0-270
              newValue = (normalizedAngle / 270) * (max - min) + min;
              onChange(newValue);
            }
        }
    }, [isDragging, min, max, onChange]);

    const handleMouseUp = useCallback(() => {
        setIsDragging(false);
    }, []);

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, handleMouseMove, handleMouseUp]);


    return (
        <div className="flex flex-col items-center gap-2">
            <Label className="text-xs">{label}</Label>
            <div 
                ref={knobRef}
                onMouseDown={() => setIsDragging(true)}
                className="w-16 h-16 rounded-full bg-muted border-2 border-border flex items-center justify-center cursor-pointer select-none"
            >
                <div className="w-12 h-12 rounded-full bg-background border-2 border-border relative">
                    <div 
                        className="absolute top-1/2 left-1/2 w-1 h-4 bg-primary rounded-full transform -translate-x-1/2 -translate-y-1/2 origin-bottom"
                        style={{ transform: `translateX(-50%) translateY(-50%) rotate(${rotation}deg) translateY(-50%)` }}
                    />
                </div>
            </div>
            <span className="text-xs font-mono">{value.toFixed(0)}{unit}</span>
        </div>
    )
}

function MusicDonContent() {
  const {toast} = useToast();
  const { uid } = useAuth();
  
  const [tracks, _setTracks] = useState<Track[]>([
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
  const [totalDuration, _setTotalDuration] = useState(60);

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
  const masterGainRef = useRef<GainNode | null>(null);
  const reverbNodeRef = useRef<ConvolverNode | null>(null);
  const reverbGainRef = useRef<GainNode | null>(null);
  const lowPassFilterRef = useRef<BiquadFilterNode | null>(null);
  const highPassFilterRef = useRef<BiquadFilterNode | null>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  const playingSourcesRef = useRef<Map<string, AudioBufferSourceNode>>(new Map());
  const animationFrameRef = useRef<number>();
  const playbackStartTimeRef = useRef(0);
  const playbackStartOffsetRef = useRef(0);
  
  const [autotuneKey, setAutotuneKey] = useState('C');
  const [autotuneScale, setAutotuneScale] = useState('Major');
  const [isRenamingTrackId, setIsRenamingTrackId] = useState<number | null>(null);

  const [mastering, setMastering] = useState({ masterGain: 80, lowPass: 20000, highPass: 20, reverb: 0 });
  
  const [history, setHistory] = useState<EditorState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isRestoringHistory = useRef(false);


  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0, clipId: null });
  const [loading, setLoading] = useState(false);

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
    if (isRestoringHistory.current) return;
    const newState = getCurrentState();
    const currentHistory = history.slice(0, historyIndex + 1);
    setHistory([...currentHistory, newState]);
    setHistoryIndex(currentHistory.length);
  }, [getCurrentState, history, historyIndex]);

  const setTracks = useCallback((updater: (prevTracks: Track[]) => Track[], shouldRecordHistory = false) => {
      _setTracks(updater);
      if (shouldRecordHistory && !isRestoringHistory.current) {
          recordHistory();
      }
  }, [recordHistory]);
  
  const setTotalDuration = useCallback((updater: (prevDuration: number) => number, shouldRecordHistory = false) => {
    _setTotalDuration(updater);
    if(shouldRecordHistory && !isRestoringHistory.current) {
        recordHistory();
    }
  }, [recordHistory]);

  const restoreState = useCallback(async (state: EditorState) => {
    isRestoringHistory.current = true;
    if (isPlaying) setIsPlaying(false);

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
    
    setTimeout(() => { isRestoringHistory.current = false; }, 0);
  }, [isPlaying, tracks]);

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

   const setupAudioContext = useCallback(async () => {
    const context = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioContextRef.current = context;

    masterGainRef.current = context.createGain();
    
    highPassFilterRef.current = context.createBiquadFilter();
    highPassFilterRef.current.type = 'highpass';
    highPassFilterRef.current.frequency.value = mastering.highPass;

    lowPassFilterRef.current = context.createBiquadFilter();
    lowPassFilterRef.current.type = 'lowpass';
    lowPassFilterRef.current.frequency.value = mastering.lowPass;

    reverbNodeRef.current = context.createConvolver();
    reverbGainRef.current = context.createGain();
    reverbGainRef.current.gain.value = mastering.reverb;
    
    // Create a simple impulse response for reverb
    const impulseResponse = context.createBuffer(2, context.sampleRate * 2, context.sampleRate);
    for (let i = 0; i < 2; i++) {
        const channelData = impulseResponse.getChannelData(i);
        for (let j = 0; j < impulseResponse.length; j++) {
            channelData[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / impulseResponse.length, 2);
        }
    }
    reverbNodeRef.current.buffer = impulseResponse;

    // Set up the audio graph
    masterGainRef.current.connect(highPassFilterRef.current);
    highPassFilterRef.current.connect(lowPassFilterRef.current);

    // Dry path
    lowPassFilterRef.current.connect(context.destination);
    
    // Wet path (reverb)
    lowPassFilterRef.current.connect(reverbGainRef.current);
    reverbGainRef.current.connect(reverbNodeRef.current);
    reverbNodeRef.current.connect(context.destination);
    
  }, [mastering.highPass, mastering.lowPass, mastering.reverb]);
  
  const stopPlayback = useCallback(() => {
    playingSourcesRef.current.forEach(source => {
        try { source.stop(0); source.disconnect(); } catch (e) {}
    });
    playingSourcesRef.current.clear();
    if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = undefined;
    }
  }, []);


  useEffect(() => {
    setupAudioContext();

    const handleKeyDown = (e: KeyboardEvent) => {
        if((e.key === 'Delete' || e.key === 'Backspace') && selectedClipId) {
            handleDeleteClip(selectedClipId);
        }
        if (e.ctrlKey || e.metaKey) {
          if (e.key === 'z') { e.preventDefault(); handleUndo(); } 
          else if (e.key === 'y' || (e.shiftKey && e.key === 'z')) { e.preventDefault(); handleRedo(); }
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
      stopPlayback();
      audioContextRef.current?.close();
      if(animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('click', handleClick);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const handleMasteringChange = (param: keyof typeof mastering, value: number) => {
    setMastering(prev => ({ ...prev, [param]: value }));

    if (!audioContextRef.current) return;
    const { currentTime } = audioContextRef.current;

    if (param === 'masterGain' && masterGainRef.current) masterGainRef.current.gain.setTargetAtTime(value / 100, currentTime, 0.01);
    else if (param === 'lowPass' && lowPassFilterRef.current) lowPassFilterRef.current.frequency.setTargetAtTime(value, currentTime, 0.01);
    else if (param === 'highPass' && highPassFilterRef.current) highPassFilterRef.current.frequency.setTargetAtTime(value, currentTime, 0.01);
    else if (param === 'reverb' && reverbGainRef.current) reverbGainRef.current.gain.setTargetAtTime(value, currentTime, 0.01);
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
    
    setTracks(prevTracks => {
        const newTracks = prevTracks.map(track => {
            if(track.id === trackId) {
                return { ...track, clips: [...track.clips, newClip]};
            }
            return track;
        });
        return newTracks;
    }, true);

    if (newClip.end > totalDuration) {
        setTotalDuration(prev => Math.ceil(newClip.end) + 20, true);
    }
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

        mediaRecorderRef.current.ondataavailable = (event) => audioChunksRef.current.push(event.data);

        mediaRecorderRef.current.onstop = () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
          const audioUrl = URL.createObjectURL(audioBlob);
          addClipToTrack({ url: audioUrl, name: `Recording ${new Date().toLocaleTimeString()}`, start: currentTime }, activeTrackId);
          stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorderRef.current.start();
        setIsRecording(true);
        toast({ title: 'Recording started!', description: 'Click the record button again to stop.' });

      } catch (err) {
        console.error("Error starting recording:", err);
        toast({ variant: 'destructive', title: 'Microphone access denied', description: 'Please allow microphone access in your browser settings.' });
      }
    }
  };

  const handleUploadClick = () => fileInputRef.current?.click();

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
        const url = URL.createObjectURL(file);
        await addClipToTrack({ url, name: file.name, start: currentTime }, activeTrackId);
        toast({ title: "File Uploaded", description: `${file.name} has been added to the timeline.`});
    }
  }

   const handleExport = async () => {
    if (!audioContextRef.current) { toast({ variant: "destructive", title: "Audio engine not ready" }); return; }
    setLoading(true);
    toast({ title: "Exporting project..." });

    try {
        const maxDuration = tracks.reduce((max, track) => Math.max(max, track.clips.reduce((clipMax, clip) => Math.max(clipMax, clip.end), 0)), 0);
        if (maxDuration === 0) { toast({ variant: "destructive", title: "Project is empty" }); setLoading(false); return; }

        const offlineCtx = new OfflineAudioContext(audioContextRef.current.destination.channelCount, Math.ceil(audioContextRef.current.sampleRate * maxDuration), audioContextRef.current.sampleRate);
        const finalMasterGain = offlineCtx.createGain();
        finalMasterGain.gain.value = mastering.masterGain / 100;
        
        const finalLpf = offlineCtx.createBiquadFilter(); finalLpf.type = 'lowpass'; finalLpf.frequency.value = mastering.lowPass;
        const finalHpf = offlineCtx.createBiquadFilter(); finalHpf.type = 'highpass'; finalHpf.frequency.value = mastering.highPass;
        
        finalMasterGain.connect(finalLpf);
        finalLpf.connect(finalHpf);
        finalHpf.connect(offlineCtx.destination);

        const soloTrack = tracks.find(t => t.isSolo);
        const tracksToProcess = soloTrack ? [soloTrack] : tracks.filter(t => !t.isMuted);

        tracksToProcess.forEach(track => {
            const trackGainNode = offlineCtx.createGain();
            trackGainNode.gain.value = track.volume / 100;
            trackGainNode.connect(finalMasterGain);
            track.clips.forEach(clip => {
                if(clip.buffer) {
                    const source = offlineCtx.createBufferSource();
                    source.buffer = clip.buffer;
                    source.connect(trackGainNode);
                    source.start(clip.start, 0, clip.end - clip.start);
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
        toast({ variant: "destructive", title: "Export Failed" });
    } finally { setLoading(false); }
  };

  const bufferToWav = (buffer: AudioBuffer) => {
    const numOfChan = buffer.numberOfChannels, length = buffer.length * numOfChan * 2 + 44, wavBuffer = new ArrayBuffer(length), view = new DataView(wavBuffer), channels = [], sampleRate = buffer.sampleRate;
    let pos = 0;
    const setUint16 = (data: number) => { view.setUint16(pos, data, true); pos += 2; }
    const setUint32 = (data: number) => { view.setUint32(pos, data, true); pos += 4; }
    setUint32(0x46464952); setUint32(length - 8); setUint32(0x45564157); setUint32(0x20746d66); setUint32(16); setUint16(1); setUint16(numOfChan); setUint32(sampleRate); setUint32(sampleRate * 2 * numOfChan); setUint16(numOfChan * 2); setUint16(16); setUint32(0x61746164); setUint32(length - pos - 4);
    for(let i = 0; i < buffer.numberOfChannels; i++) channels.push(buffer.getChannelData(i));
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
    if(activeTool === 'move') setIsMoving({ clipId, trackId, startX: e.clientX, originalStart: tracks.find(t => t.id === trackId)!.clips.find(c => c.id === clipId)!.start });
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
        currentTracks.map(track => ({ ...track, clips: track.clips.map(clip => {
            if (clip.id === isTrimming.clipId) {
              const newClip = { ...clip };
              if (isTrimming.handle === 'start') {
                const originalEnd = newClip.end; newClip.start = Math.max(0, newTime);
                if (newClip.start >= originalEnd) newClip.start = originalEnd - 0.1;
              } else { newClip.end = Math.max(newClip.start + 0.1, newTime); }
              return newClip;
            }
            return clip;
          }) }))
      );
    } else if (isMoving) {
      const dx = e.clientX - isMoving.startX;
      const dSeconds = dx / PIXELS_PER_SECOND;
      setTracks(currentTracks => currentTracks.map(track => {
          if (track.id === isMoving.trackId) {
            return { ...track, clips: track.clips.map(clip => {
                if (clip.id === isMoving.clipId) {
                  const duration = clip.end - clip.start;
                  const newStart = Math.max(0, isMoving.originalStart + dSeconds);
                  return { ...clip, start: newStart, end: newStart + duration };
                }
                return clip;
              }) };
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
          setTotalDuration(Math.ceil(clip.end) + 20, true);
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
    setTracks(prev => prev.map(track => ({ ...track, clips: track.clips.filter(clip => clip.id !== clipId) })), true);
    setSelectedClipId(null);
    toast({title: "Clip Deleted"});
  }

  const handleSplitClip = (e: ReactMouseEvent, clipId: string) => {
    if(activeTool !== 'cut' || !timelineRef.current) return;
    
    const timelineRect = timelineRef.current.getBoundingClientRect();
    const splitTime = (e.clientX - timelineRect.left + timelineRef.current.scrollLeft) / PIXELS_PER_SECOND;

    let clipToSplit: Clip | undefined, trackOfClip: Track | undefined;
    for(const track of tracks) {
        const clip = track.clips.find(c => c.id === clipId);
        if(clip) { clipToSplit = clip; trackOfClip = track; break; }
    }

    if(!clipToSplit || !trackOfClip || splitTime <= clipToSplit.start || splitTime >= clipToSplit.end) return;

    const firstPart = {...clipToSplit, end: splitTime};
    const secondPart = { ...clipToSplit, id: `${Date.now()}-${Math.random()}`, start: splitTime };
    
    setTracks(prev => prev.map(t => {
        if(t.id === trackOfClip!.id) return { ...t, clips: [...t.clips.filter(c => c.id !== clipId), firstPart, secondPart] }
        return t;
    }), true);
    toast({ title: 'Clip Split' });
  }

  const handleDeleteTrack = (trackId: number) => {
      setTracks(prev => prev.filter(t => t.id !== trackId), true);
      if (activeTrackId === trackId && tracks.length > 1) {
        const remainingTracks = tracks.filter(t => t.id !== trackId);
        setActiveTrackId(remainingTracks[0].id);
      } else if (tracks.length <= 1) {
        // handle case where last track is deleted
        // maybe add a default track back?
      }
      toast({title: "Track Deleted"});
  }

  const handleRenameTrack = (trackId: number, newName: string) => {
      setTracks(prev => prev.map(t => t.id === trackId ? {...t, name: newName} : t), true);
      setIsRenamingTrackId(null);
  }

  const startPlayback = useCallback(() => {
    if (!audioContextRef.current || !masterGainRef.current) return;
    
    const context = audioContextRef.current;
    if (context.state === 'suspended') {
        context.resume();
    }
    
    stopPlayback();

    const soloTrack = tracks.find(t => t.isSolo);
    const tracksToPlay = soloTrack ? [soloTrack] : tracks.filter(t => !t.isMuted);
    
    const startTime = context.currentTime;
    playbackStartTimeRef.current = startTime;
    playbackStartOffsetRef.current = currentTime;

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
                const duration = clip.end - clip.start - offset;

                if (duration > 0) {
                    source.start(startTime, offset);
                    playingSourcesRef.current.set(clip.id, source);
                }
            }
        });
    });
    
    const animate = () => {
      if (!audioContextRef.current || !isPlaying) return;
      const elapsedTime = audioContextRef.current.currentTime - playbackStartTimeRef.current;
      const newCurrentTime = playbackStartOffsetRef.current + elapsedTime;

      if (newCurrentTime >= totalDuration) {
          setIsPlaying(false);
          setCurrentTime(0);
          stopPlayback();
          return;
      }
      setCurrentTime(newCurrentTime);
      animationFrameRef.current = requestAnimationFrame(animate);
    };
    
    animationFrameRef.current = requestAnimationFrame(animate);

  }, [tracks, currentTime, totalDuration, stopPlayback, isPlaying]);
  
  const handlePlayPause = () => {
    setIsPlaying(prev => !prev);
  }

  useEffect(() => {
    if (isPlaying) {
      startPlayback();
    } else {
      stopPlayback();
    }
  }, [isPlaying, startPlayback, stopPlayback]);

  const handleSeek = (newTime: number) => {
    const wasPlaying = isPlaying;
    if(wasPlaying) setIsPlaying(false);

    const clampedTime = Math.max(0, Math.min(newTime, totalDuration));
    setCurrentTime(clampedTime);
    
    if(wasPlaying) {
      // Use a timeout to allow state to update before restarting playback
      setTimeout(() => setIsPlaying(true), 0);
    }
  };

  const handleTimelineClick = (e: ReactMouseEvent) => {
    if (!timelineRef.current) return;
    const timelineRect = timelineRef.current.getBoundingClientRect();
    const newTime = (e.clientX - timelineRect.left + timelineRef.current.scrollLeft) / PIXELS_PER_SECOND;
    handleSeek(newTime);
  };

  const handleRewind = () => handleSeek(currentTime - 5);
  const handleFastForward = () => handleSeek(currentTime + 5);

  const urlToDataUri = async (url: string) => {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
  }

  const handleApplyAutotune = async () => {
    if (!selectedClipId) { toast({ variant: 'destructive', title: 'No clip selected' }); return; }
    if (!uid) { toast({ variant: 'destructive', title: 'Not Authenticated' }); return; }

    let trackOfClip: Track | undefined, clipToTune: Clip | undefined;
    for (const track of tracks) {
        const foundClip = track.clips.find(c => c.id === selectedClipId);
        if (foundClip) { trackOfClip = track; clipToTune = foundClip; break; }
    }
    if (!clipToTune || !trackOfClip) return;

    setLoading(true);
    toast({ title: 'Applying AI Auto-Tune...' });

    try {
        const audioDataUri = await urlToDataUri(clipToTune.url);

        const result = await autotuneClip({ audioDataUri: audioDataUri, key: autotuneKey, scale: autotuneScale, userId: uid });
        if (result.media) {
            const newBuffer = await loadAudioToBuffer(result.media);
            if (!newBuffer) throw new Error("Failed to load tuned audio");
            const newClip: Clip = { ...clipToTune, url: result.media, buffer: newBuffer, name: `${clipToTune.name} (Tuned)` };
            setTracks(prevTracks => prevTracks.map(t => t.id === trackOfClip!.id ? { ...t, clips: t.clips.map(c => c.id === selectedClipId ? newClip : c) } : t), true);
            toast({ title: 'Auto-Tune Applied!', description: `Clip tuned to ${autotuneKey} ${autotuneScale}.` });
        }
    } catch (e: any) {
        console.error("Failed to apply autotune", e);
        toast({ variant: "destructive", title: "Auto-Tune Failed", description: e.message });
    } finally { setLoading(false); }
  };


  return (
    <div className="flex-grow flex flex-col p-4 gap-4 pt-24" onMouseMove={handleTimelineMouseMove} onMouseUp={handleTimelineMouseUp} onMouseLeave={handleTimelineMouseUp}>
        {contextMenu.visible && (
            <div style={{ top: contextMenu.y, left: contextMenu.x }} className="absolute z-50 bg-card border border-border rounded-md shadow-lg p-1">
                <Button variant="ghost" className="w-full justify-start px-2 py-1 h-auto text-sm" onClick={() => { handleDeleteClip(contextMenu.clipId); setContextMenu({ ...contextMenu, visible: false }); }}>
                    <Trash2 className="mr-2 h-4 w-4" /> Delete Clip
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
            <Button variant={activeTool === 'cut' ? 'secondary' : 'ghost'} size="icon" title="Cut Tool" onClick={() => setActiveTool(activeTool === 'cut' ? 'move' : 'cut')}><Scissors/></Button>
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

      <div className="flex-grow flex gap-4 overflow-hidden">
        <div className="w-72 flex flex-col gap-2">
          {tracks.map((track) => (
              <Card 
                key={track.id}
                className={cn("p-3 space-y-3 bg-card/80 cursor-pointer relative group border-2 border-transparent", activeTrackId === track.id && "border-primary/80 bg-primary/10")}
                onClick={() => setActiveTrackId(track.id)}
              >
                  <div className="flex items-center justify-between gap-2">
                       {isRenamingTrackId === track.id ? (
                          <input type="text" defaultValue={track.name} onBlur={(e) => handleRenameTrack(track.id, e.target.value)} onKeyDown={(e) => { if(e.key === 'Enter') handleRenameTrack(track.id, e.currentTarget.value) }} autoFocus className="bg-input border-b border-primary outline-none font-bold truncate w-full"/>
                      ) : (
                          <p className="font-bold truncate text-sm" onDoubleClick={() => setIsRenamingTrackId(track.id)} title="Double-click to rename">{track.name}</p>
                      )}
                      <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 flex-shrink-0" onClick={() => handleDeleteTrack(track.id)}>
                          <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive"/>
                      </Button>
                  </div>

                  <div className="flex items-center gap-2">
                     <Button size="icon" variant="outline" className={cn("w-8 h-8", track.isMuted && "bg-destructive text-destructive-foreground")} onClick={(e) => { e.stopPropagation(); setTracks(tracks.map(t => t.id === track.id ? {...t, isMuted: !t.isMuted} : t), true)}} title="Mute"><VolumeX/></Button>
                     <Button size="icon" variant="outline" className={cn("w-8 h-8", track.isSolo && "bg-accent text-accent-foreground")} onClick={(e) => { e.stopPropagation(); setTracks(tracks.map(t => t.id === track.id ? {...t, isSolo: !t.isSolo} : t), true)}} title="Solo"><Headphones/></Button>
                      <Volume2 className="text-muted-foreground flex-shrink-0" />
                      <Slider value={[track.volume]} onValueChange={(v) => setTracks(tracks.map(t => t.id === track.id ? {...t, volume: v[0]} : t), false)} onValueCommit={() => recordHistory()} max={100} step={1} className="w-full" />
                  </div>
              </Card>
          ))}
           <Button variant="outline" className="w-full mt-2" onClick={() => { setTracks(prev => [...prev, {id: Date.now(), name: `Track ${prev.length + 1}`, clips: [], volume: 80, isMuted: false, isSolo: false}], true); }}><Plus className="mr-2"/> Add Track</Button>
        </div>

        <Card className="flex-grow bg-card/50 p-2 overflow-x-auto" onClick={handleTimelineClick}>
           <div ref={timelineRef} className="relative h-full" style={{width: `${totalDuration * PIXELS_PER_SECOND}px`}}>
              <div className="h-6 flex items-center border-b border-border">
                {Array.from({ length: Math.ceil(totalDuration / 5) }).map((_, i) => (
                  <div key={i} className="text-xs text-muted-foreground text-left border-l border-border/50 pl-1" style={{ width: `${PIXELS_PER_SECOND * 5}px`}}>{i * 5}s</div>
                ))}
              </div>
              <div className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-20 pointer-events-none" style={{ left: `${currentTime * PIXELS_PER_SECOND}px` }}/>
              <div className="space-y-2 mt-2 h-[calc(100%-3rem)]">
                 {tracks.map(track => (
                  <div key={track.id} className={cn("h-16 bg-background/50 rounded-md relative", activeTrackId === track.id && "bg-muted/50")} onClick={(e) => e.stopPropagation()}>
                    {track.clips.map(clip => (
                      <div key={clip.id} className={cn("absolute h-full bg-primary/50 border border-primary rounded-md p-2 overflow-hidden flex items-center group", selectedClipId === clip.id && "ring-2 ring-accent z-10", activeTool === 'move' && 'cursor-move', activeTool === 'cut' && 'cursor-crosshair' )} style={{ left: `${clip.start * PIXELS_PER_SECOND}px`, width: `${(clip.end - clip.start) * PIXELS_PER_SECOND}px` }} onMouseDown={(e) => handleClipMouseDown(e, clip.id, track.id)} onClick={(e) => { e.stopPropagation(); handleSplitClip(e, clip.id); }} onContextMenu={(e) => handleClipContextMenu(e, clip.id)}>
                          <div onMouseDown={(e) => handleTrimMouseDown(e, clip.id, 'start')} className="absolute left-0 top-0 h-full w-2 cursor-ew-resize bg-primary/50 opacity-0 group-hover:opacity-100 z-10"/>
                          <p className="text-xs text-primary-foreground truncate pointer-events-none">{clip.name}</p>
                          <div onMouseDown={(e) => handleTrimMouseDown(e, clip.id, 'end')} className="absolute right-0 top-0 h-full w-2 cursor-ew-resize bg-primary/50 opacity-0 group-hover:opacity-100 z-10"/>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-4 mt-4">
         <Card className="bg-card/80">
               <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Music4 /> AI Auto-Tune</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                      <div>
                          <Label>Key</Label>
                           <Select value={autotuneKey} onValueChange={setAutotuneKey}>
                              <SelectTrigger><SelectValue/></SelectTrigger>
                              <SelectContent>{musicalKeys.map(key => <SelectItem key={key} value={key}>{key}</SelectItem>)}</SelectContent>
                          </Select>
                      </div>
                      <div>
                          <Label>Scale</Label>
                          <Select value={autotuneScale} onValueChange={setAutotuneScale}>
                              <SelectTrigger><SelectValue/></SelectTrigger>
                              <SelectContent>{musicalScales.map(scale => <SelectItem key={scale} value={scale}>{scale}</SelectItem>)}</SelectContent>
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
             <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><SlidersHorizontal/> Master Rack</CardTitle></CardHeader>
             <CardContent className="p-4 flex items-center justify-around">
                <div className="flex flex-col items-center gap-2">
                    <Label>Master Gain</Label>
                    <Slider orientation="vertical" value={[mastering.masterGain]} onValueChange={(v) => handleMasteringChange('masterGain', v[0])} max={100} step={1} className="h-32"/>
                    <span className="text-xs font-mono">{mastering.masterGain.toFixed(0)}%</span>
                </div>
                <div className="flex items-center justify-around gap-4">
                  <Knob label="HP Filter" value={mastering.highPass} min={20} max={5000} onChange={(v) => handleMasteringChange('highPass', v)} unit="Hz"/>
                  <Knob label="LP Filter" value={mastering.lowPass} min={200} max={20000} onChange={(v) => handleMasteringChange('lowPass', v)} unit="Hz" />
                </div>
                <div className="flex flex-col items-center gap-2">
                    <Label>Reverb</Label>
                    <Slider orientation="vertical" value={[mastering.reverb]} onValueChange={(v) => handleMasteringChange('reverb', v[0])} max={1} step={0.01} className="h-32"/>
                    <span className="text-xs font-mono">{(mastering.reverb * 100).toFixed(0)}%</span>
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
