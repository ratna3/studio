
// src/app/video-don/page.tsx
'use client';

import React, { useState, useRef, useEffect, useCallback, MouseEvent as ReactMouseEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Upload,
  Clapperboard,
  Scissors,
  Hand,
  PlusSquare,
  Trash2,
  Film,
  Music,
  ImageIcon,
  Play,
  Pause,
  ZoomIn,
  ZoomOut,
  Settings2,
  Download,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Copy,
  Undo2,
  Redo2,
  Wand2,
  Square,
  RectangleHorizontal,
  RectangleVertical,
  ChevronDown,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AuthGuard } from '@/components/layout/AuthGuard';
import { videoGeneration } from '@/ai/flows/video-generation';
import { imageGeneration } from '@/ai/flows/image-generation';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';


// --- Types ---

type AssetType = 'video' | 'audio' | 'image';

interface Asset {
  id: string;
  name: string;
  type: AssetType;
  url: string;
  duration?: number; // for video/audio
}

interface TimelineClip {
  id: string;
  assetId: string;
  trackId: string;
  start: number; // in seconds
  end: number; // in seconds
  clipStart: number; // start time within the source asset
  properties: {
    opacity: number;
    scale: number;
    position: { x: number; y: number };
  };
}

interface TimelineTrack {
  id: string;
  name: string;
  type: 'video' | 'audio';
  clips: TimelineClip[];
  visible: boolean;
  locked: boolean;
}

type TransitionType = 'cross-fade' | 'fade-to-black';

interface Transition {
  id: string;
  type: TransitionType;
  duration: number; // in seconds
  fromClipId: string;
  toClipId: string;
}

interface EditorState {
  assets: Asset[];
  tracks: TimelineTrack[];
  transitions: Transition[];
  totalDuration: number;
}


// --- Constants ---

const PIXELS_PER_SECOND = 60;
const INITIAL_TRACKS: TimelineTrack[] = [
  { id: 'v1', name: "Video 1", type: 'video', clips: [], visible: true, locked: false },
  { id: 'a1', name: "Audio 1", type: 'audio', clips: [], visible: true, locked: false },
];

const availableTransitions: {type: TransitionType, name: string}[] = [
    { type: 'cross-fade', name: 'Cross Fade' },
    { type: 'fade-to-black', name: 'Fade to Black' },
];

const aspectRatios = {
    '16:9': { name: 'Widescreen (16:9)', icon: RectangleHorizontal },
    '9:16': { name: 'Vertical (9:16)', icon: RectangleVertical },
    '1:1': { name: 'Square (1:1)', icon: Square },
};

function VideoDonContent() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [tracks, setTracks] = useState<TimelineTrack[]>(INITIAL_TRACKS);
  const [transitions, setTransitions] = useState<Transition[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [selectedTransitionId, setSelectedTransitionId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(60); // 60 seconds default
  const [zoom, setZoom] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTool, setActiveTool] = useState<'hand' | 'razor'>('hand');
  const [aspectRatio, setAspectRatio] = useState<keyof typeof aspectRatios>('16:9');


  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const programMonitorRef = useRef<HTMLDivElement>(null);
  const timelineContainerRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number>();
  const lastTimeRef = useRef<number>(0);


  const [isMovingClip, setIsMovingClip] = useState<{ clipId: string; startX: number; originalStart: number, trackId: string } | null>(null);
  const [isTrimmingClip, setIsTrimmingClip] = useState<{ clipId: string; handle: 'start' | 'end'; originalStart: number; originalEnd: number; originalClipStart: number; } | null>(null);
  
  const [history, setHistory] = useState<EditorState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isRestoringHistory = useRef(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  
  const [aiImagePrompt, setAiImagePrompt] = useState('');
  const [aiStickerPrompt, setAiStickerPrompt] = useState('');
  const [isImageLoading, setIsImageLoading] = useState(false);
  const [isStickerLoading, setIsStickerLoading] = useState(false);

  const selectedAsset = assets.find(a => a.id === selectedAssetId) || null;
  const selectedClip = tracks.flatMap(t => t.clips).find(c => c.id === selectedClipId) || null;

  const recordHistory = useCallback(() => {
    if (isRestoringHistory.current) return;
    const currentState: EditorState = {
        assets: JSON.parse(JSON.stringify(assets)),
        tracks: JSON.parse(JSON.stringify(tracks)),
        transitions: JSON.parse(JSON.stringify(transitions)),
        totalDuration,
    };
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(currentState);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
}, [assets, tracks, transitions, totalDuration, history, historyIndex]);

const restoreState = (state: EditorState) => {
    isRestoringHistory.current = true;
    setAssets(state.assets);
    setTracks(state.tracks);
    setTransitions(state.transitions);
    setTotalDuration(state.totalDuration);
    setTimeout(() => {
      isRestoringHistory.current = false;
    }, 0);
};

const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        restoreState(history[newIndex]);
    }
}, [history, historyIndex]);

const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
        const newIndex = historyIndex + 1;
        setHistoryIndex(newIndex);
        restoreState(history[newIndex]);
    }
}, [history, historyIndex]);

useEffect(() => {
    recordHistory();
// eslint-disable-next-line react-hooks/exhaustive-deps
}, []);

const handleDeleteClip = (clipId: string) => {
  setTracks(prev => prev.map(track => ({
      ...track,
      clips: track.clips.filter(c => c.id !== clipId)
  })));
  setTransitions(prev => prev.filter(t => t.fromClipId !== clipId && t.toClipId !== clipId));
  setSelectedClipId(null);
  recordHistory();
};

const handleDeleteTransition = (transitionId: string) => {
  setTransitions(prev => prev.filter(t => t.id !== transitionId));
  setSelectedTransitionId(null);
  recordHistory();
}

useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.ctrlKey || e.metaKey) {
            if (e.key === 'z') { e.preventDefault(); handleUndo(); }
            if (e.key === 'y' || (e.shiftKey && e.key === 'z')) { e.preventDefault(); handleRedo(); }
        }
        if ((e.key === 'Delete' || e.key === 'Backspace') && (selectedClipId || selectedTransitionId)) {
            if (selectedClipId) handleDeleteClip(selectedClipId);
            if (selectedTransitionId) handleDeleteTransition(selectedTransitionId);
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
}, [selectedClipId, selectedTransitionId, handleUndo, handleRedo]);


const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      const url = URL.createObjectURL(file);
      let type: AssetType = 'video';
      if (file.type.startsWith('audio/')) type = 'audio';
      if (file.type.startsWith('image/')) type = 'image';

      const newAsset: Asset = {
        id: `asset-${Date.now()}-${Math.random()}`,
        name: file.name,
        type,
        url,
      };

      if (type === 'video' || type === 'audio') {
        const mediaElement = document.createElement(type) as HTMLVideoElement | HTMLAudioElement;
        mediaElement.src = url;
        mediaElement.onloadedmetadata = () => {
          newAsset.duration = mediaElement.duration;
          setAssets(prev => [...prev, newAsset]);
          recordHistory();
        };
      } else {
          newAsset.duration = 5; // Default 5s duration for images
          setAssets(prev => [...prev, newAsset]);
          recordHistory();
      }
    });
    toast({ title: `${files.length} file(s) added to media bin.` });
  };
  
  const handleAddToTimeline = (asset: Asset) => {
    const targetTrackType = asset.type === 'image' ? 'video' : asset.type;
    let targetTrack = tracks.find(t => t.type === targetTrackType && !t.locked);
    
    if(!targetTrack) {
        targetTrack = tracks.find(t => t.type === targetTrackType);
        if(!targetTrack) {
            toast({ variant: 'destructive', title: 'No suitable track', description: `Add a ${targetTrackType} track.`});
            return;
        }
        if (targetTrack.locked) {
            toast({ variant: 'destructive', title: 'Track locked', description: `Please unlock "${targetTrack.name}" to add clips.`});
            return;
        }
    }

    const newClip: TimelineClip = {
        id: `clip-${Date.now()}-${Math.random()}`,
        assetId: asset.id,
        trackId: targetTrack.id,
        start: currentTime,
        end: currentTime + (asset.duration || 5),
        clipStart: 0,
        properties: { opacity: 100, scale: 1, position: {x: 0, y: 0} }
    };

    setTracks(tracks.map(t => t.id === targetTrack!.id ? {...t, clips: [...t.clips, newClip]} : t));
    setTotalDuration(prev => Math.max(prev, newClip.end));
    recordHistory();
  }
  
  const handleAddTrack = (type: 'video' | 'audio') => {
      const count = tracks.filter(t => t.type === type).length + 1;
      const newTrack: TimelineTrack = {
          id: `${type.charAt(0)}${Date.now()}`,
          name: `${type === 'video' ? 'Video' : 'Audio'} ${count}`,
          type,
          clips: [],
          visible: true,
          locked: false
      };
      setTracks(prev => [newTrack, ...prev]);
      recordHistory();
  }
  
    const handleDeleteTrack = (trackId: string) => {
        setTracks(prev => prev.filter(t => t.id !== trackId));
        recordHistory();
    };

    const handleExport = () => {
        toast({
            title: 'Exporting... (Coming Soon!)',
            description: 'A full server-side rendering pipeline is being built for high-quality exports.',
        });
    };

  const renderAsset = (asset: Asset) => {
    const Icon = asset.type === 'video' ? Film : asset.type === 'audio' ? Music : ImageIcon;
    return (
      <Card
        key={asset.id}
        className={cn(
          'p-2 cursor-pointer hover:bg-muted',
          selectedAsset?.id === asset.id && 'bg-primary/20'
        )}
        onClick={() => setSelectedAssetId(asset.id)}
        onDoubleClick={() => handleAddToTimeline(asset)}
      >
        <div className="flex items-center gap-2">
          <Icon className="w-6 h-6 text-primary" />
          <div className="flex-grow">
            <p className="text-sm font-medium truncate">{asset.name}</p>
            <p className="text-xs text-muted-foreground">{asset.type} {asset.duration ? `(${asset.duration.toFixed(2)}s)` : ''}</p>
          </div>
        </div>
      </Card>
    );
  };
  
  const handlePlayPause = useCallback(() => {
    setIsPlaying(prev => !prev);
  }, []);

  const syncPlayhead = useCallback(() => {
    const monitor = programMonitorRef.current;
    if (!monitor) return;

    // Clear previous state
    monitor.innerHTML = '';
    monitor.style.backgroundColor = 'black';

    const activeVideoClips = tracks
        .filter(t => t.type === 'video' && t.visible)
        .flatMap(t => t.clips)
        .filter(c => currentTime >= c.start && currentTime < c.end)
        .sort((a, b) => tracks.findIndex(t => t.id === b.trackId) - tracks.findIndex(t => t.id === a.trackId));

    if (activeVideoClips.length === 0) {
        return;
    }
    
    const activeTransition = transitions.find(t => {
        const fromClip = tracks.flatMap(tr => tr.clips).find(c => c.id === t.fromClipId);
        return fromClip && currentTime >= fromClip.end - t.duration && currentTime < fromClip.end;
    });

    const createMediaElement = (asset: Asset, clip: TimelineClip, opacity: number) => {
        const el = document.createElement(asset.type === 'image' ? 'img' : 'video') as HTMLImageElement | HTMLVideoElement;
        el.src = asset.url;
        el.style.position = 'absolute';
        el.style.width = '100%';
        el.style.height = '100%';
        el.style.objectFit = 'contain';
        el.style.opacity = `${opacity * (clip.properties.opacity / 100)}`;
        el.style.transform = `scale(${clip.properties.scale})`;
        if ('currentTime' in el) {
            (el as HTMLVideoElement).currentTime = clip.clipStart + (currentTime - clip.start);
            (el as HTMLVideoElement).muted = true; // Mute video elements in preview
        }
        return el;
    };

    if (activeTransition) {
        const fromClip = tracks.flatMap(tr => tr.clips).find(c => c.id === activeTransition.fromClipId)!;
        const toClip = tracks.flatMap(tr => tr.clips).find(c => c.id === activeTransition.toClipId)!;
        const fromAsset = assets.find(a => a.id === fromClip.assetId)!;
        const toAsset = assets.find(a => a.id === toClip.assetId)!;
        const progress = (currentTime - (fromClip.end - activeTransition.duration)) / activeTransition.duration;

        let fromOpacity = 1, toOpacity = 0;
        if (activeTransition.type === 'cross-fade') {
            fromOpacity = 1 - progress;
            toOpacity = progress;
        } else if (activeTransition.type === 'fade-to-black') {
            fromOpacity = Math.min(1, (1-progress) * 2);
            toOpacity = Math.max(0, (progress - 0.5) * 2);
        }

        const fromEl = createMediaElement(fromAsset, fromClip, fromOpacity);
        const toEl = createMediaElement(toAsset, toClip, toOpacity);
        
        monitor.appendChild(fromEl);
        if (toClip) monitor.appendChild(toEl);

    } else {
         const topClip = activeVideoClips[0];
         const asset = assets.find(a => a.id === topClip.assetId);
         if (!asset) return;
         
         const el = createMediaElement(asset, topClip, 1);
         monitor.appendChild(el);
    }
  }, [assets, tracks, transitions, currentTime]);

  useEffect(() => {
    syncPlayhead();
  }, [currentTime, syncPlayhead]);


  useEffect(() => {
    const updateTime = (timestamp: number) => {
        if (!isPlaying) {
            lastTimeRef.current = timestamp;
            return;
        };

        const delta = (timestamp - lastTimeRef.current) / 1000;
        lastTimeRef.current = timestamp;

        setCurrentTime(prev => {
            const newTime = prev + delta;
            if (newTime >= totalDuration) {
                setIsPlaying(false);
                return 0;
            }
            return newTime;
        });
        
        animationFrameRef.current = requestAnimationFrame(updateTime);
    }

    if (isPlaying) {
        lastTimeRef.current = performance.now();
        const videoElement = programMonitorRef.current?.querySelector('video');
        if (videoElement) {
            videoElement.play().catch(e => console.error("Playback error:", e));
        }
        animationFrameRef.current = requestAnimationFrame(updateTime);
    } else {
        const videoElement = programMonitorRef.current?.querySelector('video');
        if (videoElement) videoElement.pause();
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
        }
    }
    
    return () => {
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
        }
    }
  }, [isPlaying, totalDuration]);


  const handleSeek = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineContainerRef.current) return;
    const timelineRect = timelineContainerRef.current.getBoundingClientRect();
    const clickX = event.clientX - timelineRect.left;
    const newTime = (timelineContainerRef.current.scrollLeft + clickX) / (PIXELS_PER_SECOND * zoom);
    setCurrentTime(Math.max(0, Math.min(newTime, totalDuration)));
  };

  const handleClipMouseDown = (e: ReactMouseEvent, clip: TimelineClip, track: TimelineTrack) => {
    if (track.locked || activeTool !== 'hand') return;
    e.stopPropagation();
    setSelectedClipId(clip.id);
    setSelectedTransitionId(null);
    setIsMovingClip({ clipId: clip.id, startX: e.clientX, originalStart: clip.start, trackId: track.id });
  };

  const handleTrimMouseDown = (e: ReactMouseEvent, clip: TimelineClip, track: TimelineTrack, handle: 'start' | 'end') => {
    if (track.locked || activeTool !== 'hand') return;
    e.stopPropagation();
    setSelectedClipId(clip.id);
    setSelectedTransitionId(null);
    setIsTrimmingClip({ clipId: clip.id, handle, originalStart: clip.start, originalEnd: clip.end, originalClipStart: clip.clipStart });
  };
  
  const handleTimelineMouseMove = (e: ReactMouseEvent) => {
    const timeline = timelineContainerRef.current;
    if (!timeline) return;

    if (isMovingClip) {
        const dx = e.clientX - isMovingClip.startX;
        const dSeconds = dx / (PIXELS_PER_SECOND * zoom);
        setTracks(prevTracks => prevTracks.map(track => {
            if (track.id !== isMovingClip.trackId) return track;
            return {
                ...track,
                clips: track.clips.map(c => {
                    if (c.id === isMovingClip.clipId) {
                        const duration = c.end - c.start;
                        const newStart = Math.max(0, isMovingClip.originalStart + dSeconds);
                        return { ...c, start: newStart, end: newStart + duration };
                    }
                    return c;
                })
            }
        }));
    } else if (isTrimmingClip) {
        const asset = assets.find(a => a.id === selectedClip?.assetId);
        if (!asset || !asset.duration) return;

        const timelineRect = timeline.getBoundingClientRect();
        const mouseX = e.clientX - timelineRect.left;
        const newTime = (timeline.scrollLeft + mouseX) / (PIXELS_PER_SECOND * zoom);
        
        setTracks(prevTracks => prevTracks.map(track => ({
            ...track,
            clips: track.clips.map(c => {
                if (c.id === isTrimmingClip.clipId) {
                    if (isTrimmingClip.handle === 'start') {
                        const startDiff = newTime - isTrimmingClip.originalStart;
                        const newStart = Math.max(0, Math.min(newTime, isTrimmingClip.originalEnd - 0.1));
                        const newClipStart = Math.min(isTrimmingClip.originalClipStart + startDiff, asset.duration! - 0.1);
                        if(isTrimmingClip.originalClipStart + startDiff < 0) return c;
                        return { ...c, start: newStart, clipStart: newClipStart };
                    } else { // handle === 'end'
                        const newEnd = Math.max(newTime, isTrimmingClip.originalStart + 0.1);
                        const newDuration = newEnd - c.start;
                        if (c.clipStart + newDuration > asset.duration!) return c;
                        return { ...c, end: newEnd };
                    }
                }
                return c;
            })
        })));
    }
  };

  const handleTimelineMouseUp = () => {
    if(isMovingClip || isTrimmingClip) recordHistory();
    setIsMovingClip(null);
    setIsTrimmingClip(null);
  };
  
  const handleRazorClick = (e: ReactMouseEvent, clip: TimelineClip) => {
    if(activeTool !== 'razor') return;
    e.stopPropagation();

    const track = tracks.find(t => t.id === clip.trackId);
    if (!track || track.locked) return;

    if (!timelineContainerRef.current) return;
    const timelineRect = timelineContainerRef.current.getBoundingClientRect();
    const clickX = e.clientX - timelineRect.left;
    const splitTime = (timelineContainerRef.current.scrollLeft + clickX) / (PIXELS_PER_SECOND * zoom);

    if (splitTime <= clip.start || splitTime >= clip.end) return;

    const clip1: TimelineClip = { ...clip, end: splitTime };
    const clip2: TimelineClip = { ...clip, id: `clip-${Date.now()}`, start: splitTime, clipStart: clip.clipStart + (splitTime - clip.start) };

    setTracks(prev => prev.map(t => t.id === track.id ? { ...t, clips: [...t.clips.filter(c => c.id !== clip.id), clip1, clip2] } : t));
    recordHistory();
  };
  
  const handleAddTransition = (type: TransitionType) => {
    if (!selectedClipId) {
        toast({variant: "destructive", title: "Select a clip", description: "You must select the clip where the transition should end."});
        return;
    }

    const toClip = tracks.flatMap(t => t.clips).find(c => c.id === selectedClipId);
    if (!toClip) return;
    
    const track = tracks.find(t => t.id === toClip.trackId);
    if (!track) return;
    
    const fromClip = track.clips
        .filter(c => c.end <= toClip.start)
        .sort((a,b) => b.end - a.end)[0];

    if (!fromClip) {
        toast({variant: "destructive", title: "No preceding clip", description: "Transitions can only be added between two clips on the same track."});
        return;
    }

    if (toClip.start !== fromClip.end) {
        toast({variant: "destructive", title: "Clips are not adjacent", description: "Move clips together to add a transition."});
        return;
    }

    const duration = 1; // Default 1s
    const newTransition: Transition = {
        id: `transition-${Date.now()}`,
        type,
        duration,
        fromClipId: fromClip.id,
        toClipId: toClip.id,
    };

    setTransitions(prev => [...prev, newTransition]);
    recordHistory();
  };

  const handleGenerateVideo = async () => {
    if (!aiPrompt) {
        toast({ variant: 'destructive', title: 'Prompt is empty', description: 'Please enter a prompt to generate a video.' });
        return;
    }
    setAiLoading(true);
    toast({ title: 'AI Video Generation Started...', description: 'This may take a minute or two.' });
    try {
        const result = await videoGeneration(aiPrompt);
        
        if (result.video) {
             const newAsset: Asset = {
                id: `asset-${Date.now()}-ai`,
                name: `AI: ${aiPrompt.substring(0, 20)}...`,
                type: 'video',
                url: result.video,
              };

              const mediaElement = document.createElement('video');
              mediaElement.src = result.video;
              mediaElement.onloadedmetadata = () => {
                newAsset.duration = mediaElement.duration;
                setAssets(prev => [...prev, newAsset]);
                recordHistory();
                toast({ title: 'AI Video Generated!', description: 'The new clip has been added to your media bin.' });
              };
        }
    } catch (e: any) {
        console.error("AI Video Generation Failed", e);
        toast({ variant: 'destructive', title: 'AI Generation Failed', description: e.message || 'An unknown error occurred.' });
    } finally {
        setAiLoading(false);
    }
  }

    const handleGenerateImage = async (mode: 'generate' | 'sticker' | 'variant', prompt: string) => {
    let finalPrompt = prompt;
    let photoDataUri: string | undefined = undefined;

    if (mode === 'sticker') {
        finalPrompt = `A high-quality, professional, anime style sticker of a ${prompt} with a transparent background`;
    } else if (mode === 'variant') {
        if (!selectedAsset || selectedAsset.type !== 'image') {
            toast({ variant: 'destructive', title: 'No Image Selected', description: 'Please select an image in the media bin to generate a variant.' });
            return;
        }
        photoDataUri = selectedAsset.url;
        finalPrompt = `Generate a creative variation of this image, inspired by the following keywords: ${prompt || 'artistic, detailed'}`;
    }
    
    if (!finalPrompt && mode !== 'variant') {
        toast({ variant: 'destructive', title: 'Prompt is empty' });
        return;
    }
    
    if (mode === 'sticker') setIsStickerLoading(true);
    else setIsImageLoading(true);

    toast({ title: 'Generating AI Image...', description: 'This may take a moment.' });
    
    try {
        const result = await imageGeneration({ prompt: finalPrompt, photoDataUri });
        if (result.media) {
            const newAsset: Asset = {
                id: `asset-${Date.now()}-ai-img`,
                name: `AI: ${prompt.substring(0, 20)}...`,
                type: 'image',
                url: result.media,
                duration: 5, // Default duration for images
            };
            setAssets(prev => [...prev, newAsset]);
            recordHistory();
            toast({ title: 'AI Image Generated!', description: 'The new image has been added to your media bin.' });
        }
    } catch (e: any) {
        console.error("AI Image Generation Failed", e);
        toast({ variant: 'destructive', title: 'AI Generation Failed', description: e.message || 'An unknown error occurred.' });
    } finally {
        if (mode === 'sticker') setIsStickerLoading(false);
        else setIsImageLoading(false);
    }
  };


  const renderClipProperties = () => {
      if(!selectedClip && !selectedTransitionId) {
          return <div className="p-4 text-sm text-muted-foreground">Select a clip or transition to see its properties.</div>
      }
      
      if(selectedTransitionId) {
          const transition = transitions.find(t => t.id === selectedTransitionId);
          if(!transition) return null;
          return (
             <div className="p-4 space-y-4">
              <h3 className="font-semibold">{availableTransitions.find(at => at.type === transition.type)?.name}</h3>
              <div>
                  <Label>Duration ({transition.duration.toFixed(2)}s)</Label>
                  <Slider value={[transition.duration]} max={5} step={0.1} 
                    onValueChange={(v) => setTransitions(transitions.map(t => t.id === transition.id ? {...t, duration: v[0]} : t))} 
                    onValueCommit={recordHistory}
                  />
              </div>
          </div>
          )
      }

      if(selectedClip) {
        const updateClipProperty = (prop: keyof TimelineClip['properties'], value: any) => {
            setTracks(tracks.map(t => ({...t, clips: t.clips.map(c => c.id === selectedClip.id ? {...c, properties: {...c.properties, [prop]: value}} : c)})));
        }

        return (
            <div className="p-4 space-y-4">
                <div>
                    <Label>Opacity ({selectedClip.properties.opacity}%)</Label>
                    <Slider value={[selectedClip.properties.opacity]} max={100} onValueChange={(v) => updateClipProperty('opacity', v[0])} onValueCommit={recordHistory}/>
                </div>
                <div>
                    <Label>Scale ({selectedClip.properties.scale.toFixed(2)}x)</Label>
                    <Slider value={[selectedClip.properties.scale]} min={0.1} max={5} step={0.01} onValueChange={(v) => updateClipProperty('scale', v[0])} onValueCommit={recordHistory} />
                </div>
            </div>
        )
      }
  }

  return (
    <div className="flex flex-col h-screen bg-background text-foreground overflow-hidden">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        multiple
        accept="video/*,audio/*,image/*"
      />
      
      <div className="flex-grow flex flex-col pt-16">
        <main className="flex-grow flex flex-row gap-2 p-2" onMouseMove={handleTimelineMouseMove} onMouseUp={handleTimelineMouseUp} onMouseLeave={handleTimelineMouseUp}>
          {/* Left Panels */}
          <div className="flex flex-col w-1/4 gap-2">
             <Tabs defaultValue="media" className="flex-grow flex flex-col">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="media">Media</TabsTrigger>
                    <TabsTrigger value="generate">AI Video</TabsTrigger>
                    <TabsTrigger value="image">AI Image</TabsTrigger>
                </TabsList>
                <TabsContent value="media" className="flex-grow flex flex-col mt-0">
                    <Card className="flex-grow flex flex-col">
                        <CardHeader className="flex-row items-center justify-between p-2 border-b">
                            <CardTitle className="text-base">Media Bin</CardTitle>
                            <div className="flex items-center gap-1">
                                <Button size="icon" variant="ghost" className="w-8 h-8" onClick={() => fileInputRef.current?.click()}>
                                    <Upload className="w-4 h-4" />
                                </Button>
                                <Button size="icon" variant="ghost" className="w-8 h-8" onClick={handleExport}>
                                    <Download className="w-4 h-4" />
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="p-2 flex-grow overflow-y-auto space-y-1">
                            {assets.length > 0 ? assets.map(renderAsset) : <p className="text-sm text-muted-foreground p-4 text-center">Import media to get started.</p>}
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="generate" className="flex-grow flex flex-col mt-0">
                     <Card className="flex-grow flex flex-col">
                        <CardHeader className="p-2 border-b"><CardTitle className="text-base">AI Video Generation</CardTitle></CardHeader>
                        <CardContent className="p-4 flex-grow flex flex-col justify-between">
                            <Textarea 
                                placeholder="e.g., A majestic dragon soaring over a mystical forest at dawn."
                                className="flex-grow"
                                value={aiPrompt}
                                onChange={(e) => setAiPrompt(e.target.value)}
                            />
                            <Button className="w-full mt-2" onClick={handleGenerateVideo} disabled={aiLoading}>
                                {aiLoading ? <LoadingSpinner/> : 'Generate Video'}
                            </Button>
                        </CardContent>
                    </Card>
                </TabsContent>
                 <TabsContent value="image" className="flex-grow flex flex-col mt-0">
                     <Card className="flex-grow flex flex-col">
                        <CardHeader className="p-2 border-b"><CardTitle className="text-base">AI Image Generation</CardTitle></CardHeader>
                        <CardContent className="p-4 flex-grow flex flex-col justify-between space-y-4">
                           <div className="space-y-2">
                               <Label>Image Prompt</Label>
                                <Input 
                                    placeholder="e.g., An astronaut riding a horse"
                                    value={aiImagePrompt}
                                    onChange={(e) => setAiImagePrompt(e.target.value)}
                                />
                                <div className="grid grid-cols-2 gap-2">
                                    <Button className="w-full" onClick={() => handleGenerateImage('generate', aiImagePrompt)} disabled={isImageLoading}>
                                        {isImageLoading && !isStickerLoading ? <LoadingSpinner/> : 'Generate'}
                                    </Button>
                                    <Button className="w-full" variant="secondary" onClick={() => handleGenerateImage('variant', aiImagePrompt)} disabled={isImageLoading || !selectedAsset || selectedAsset.type !== 'image'}>
                                        {isImageLoading && !isStickerLoading ? <LoadingSpinner/> : 'Variant'}
                                    </Button>
                                </div>
                           </div>
                            <Separator />
                           <div className="space-y-2">
                               <Label>Sticker Prompt</Label>
                                <Input 
                                    placeholder="e.g., a cool anime cat"
                                    value={aiStickerPrompt}
                                    onChange={(e) => setAiStickerPrompt(e.target.value)}
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <Button className="w-full" onClick={() => handleGenerateImage('sticker', aiStickerPrompt)} disabled={isStickerLoading}>
                                      {isStickerLoading ? <LoadingSpinner/> : 'Generate'}
                                  </Button>
                                   <Button className="w-full" variant="secondary" onClick={() => handleGenerateImage('variant', aiStickerPrompt)} disabled={isStickerLoading || !selectedAsset || selectedAsset.type !== 'image'}>
                                      {isStickerLoading ? <LoadingSpinner/> : 'Variant'}
                                  </Button>
                                </div>
                           </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
            <Card className="h-1/3">
              <CardHeader className="p-2 border-b">
                <CardTitle className="text-base">Source</CardTitle>
              </CardHeader>
              <CardContent className="p-2 flex items-center justify-center h-full">
                {selectedAsset && selectedAsset.type !== 'audio' && (
                  <div className="w-full h-full bg-black">
                    {selectedAsset.type === 'video' && <video src={selectedAsset.url} controls className="w-full h-full object-contain" />}
                    {selectedAsset.type === 'image' && <img src={selectedAsset.url} alt={selectedAsset.name} className="w-full h-full object-contain" />}
                  </div>
                )}
                 {selectedAsset && selectedAsset.type === 'audio' && (
                    <div className="text-center">
                        <Music className="w-16 h-16 mx-auto text-muted-foreground"/>
                        <p className="text-sm mt-2">{selectedAsset.name}</p>
                        <audio src={selectedAsset.url} controls className="mt-4"/>
                    </div>
                )}
                {!selectedAsset && <p className="text-sm text-muted-foreground">Select an asset to preview</p>}
              </CardContent>
            </Card>
          </div>

          {/* Right Panels */}
          <div className="flex flex-col w-3/4 gap-2">
             <div className="flex-grow flex flex-row gap-2">
                <div className={cn("w-2/3 flex flex-col gap-2")}>
                    <div className={cn("p-0 bg-black flex items-center justify-center relative overflow-hidden flex-grow",
                      aspectRatio === '16:9' && 'aspect-video',
                      aspectRatio === '9:16' && 'aspect-[9/16] max-h-full mx-auto',
                      aspectRatio === '1:1' && 'aspect-square max-h-full mx-auto'
                    )}>
                      <div ref={programMonitorRef} className="w-full h-full">
                        {/* Video elements will be injected here by syncPlayhead */}
                      </div>
                    </div>
                    {/* Toolbar */}
                    <div className="flex-shrink-0 h-12 bg-card border rounded-md p-2 flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          <Button size="icon" variant="ghost" className="w-8 h-8" onClick={handlePlayPause}>
                            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          </Button>
                          <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8">Edits <ChevronDown className="w-4 h-4 ml-2"/></Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent>
                                  <DropdownMenuItem onClick={() => setActiveTool('hand')}><Hand className="mr-2"/> Move Tool</DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => setActiveTool('razor')}><Scissors className="mr-2"/> Razor Tool</DropdownMenuItem>
                                  <DropdownMenuSeparator/>
                                  <DropdownMenuItem onClick={handleUndo} disabled={historyIndex <= 0}><Undo2 className="mr-2"/> Undo</DropdownMenuItem>
                                  <DropdownMenuItem onClick={handleRedo} disabled={historyIndex >= history.length - 1}><Redo2 className="mr-2"/> Redo</DropdownMenuItem>
                              </DropdownMenuContent>
                          </DropdownMenu>
                          <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8">Transitions <ChevronDown className="w-4 h-4 ml-2"/></Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent>
                                  {availableTransitions.map(t => (
                                      <DropdownMenuItem key={t.type} onClick={() => handleAddTransition(t.type)}>
                                          <Wand2 className="mr-2"/> {t.name}
                                      </DropdownMenuItem>
                                  ))}
                              </DropdownMenuContent>
                          </DropdownMenu>
                          <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8" disabled>Effects <ChevronDown className="w-4 h-4 ml-2"/></Button>
                              </DropdownMenuTrigger>
                          </DropdownMenu>
                        </div>

                         <div className="flex items-center gap-1">
                             <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="h-8">
                                        {React.createElement(aspectRatios[aspectRatio].icon, {className: "w-4 h-4 mr-2"})}
                                        {aspectRatios[aspectRatio].name}
                                        <ChevronDown className="w-4 h-4 ml-2"/>
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent>
                                    <DropdownMenuRadioGroup value={aspectRatio} onValueChange={(v) => setAspectRatio(v as keyof typeof aspectRatios)}>
                                        {Object.entries(aspectRatios).map(([key, value]) => (
                                            <DropdownMenuRadioItem key={key} value={key}>
                                                {React.createElement(value.icon, {className: "w-4 h-4 mr-2"})}
                                                {value.name}
                                            </DropdownMenuRadioItem>
                                        ))}
                                    </DropdownMenuRadioGroup>
                                </DropdownMenuContent>
                            </DropdownMenu>
                             <Button size="icon" variant="ghost" className="w-8 h-8" onClick={() => setZoom(z => Math.min(z * 1.2, 5))}>
                                <ZoomIn className="w-4 h-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="w-8 h-8" onClick={() => setZoom(z => Math.max(z / 1.2, 0.2))}>
                                <ZoomOut className="w-4 h-4" />
                            </Button>
                         </div>
                    </div>
                </div>
              <Card className="w-1/3">
                 <Tabs defaultValue="properties" className="h-full flex flex-col">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="properties"><Settings2 className="w-4 h-4 mr-1"/> Properties</TabsTrigger>
                        <TabsTrigger value="effects" disabled><Clapperboard className="w-4 h-4 mr-1"/> Effects</TabsTrigger>
                    </TabsList>
                    <TabsContent value="properties" className="flex-grow overflow-y-auto">
                        {renderClipProperties()}
                    </TabsContent>
                    <TabsContent value="effects">
                        Effects Library
                    </TabsContent>
                </Tabs>
              </Card>
            </div>
            
            {/* Timeline */}
            <Card className="h-2/5 flex flex-col">
              <CardContent className="p-0 flex-grow flex overflow-hidden">
                <div className="w-48 p-2 space-y-2 border-r overflow-y-auto">
                   {tracks.map(track => (
                       <div key={track.id} className="h-12 flex items-center justify-between gap-2 p-2 bg-muted/50 rounded-md">
                           <p className="font-bold text-sm truncate flex-grow">{track.name}</p>
                           <div className="flex flex-shrink-0">
                               <Button size="icon" variant="ghost" className="w-6 h-6" onClick={() => { setTracks(tracks.map(t => t.id === track.id ? {...t, visible: !t.visible} : t)); recordHistory(); }}>
                                 {track.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4 text-muted-foreground" />}
                               </Button>
                                <Button size="icon" variant="ghost" className="w-6 h-6" onClick={() => { setTracks(tracks.map(t => t.id === track.id ? {...t, locked: !t.locked} : t)); recordHistory(); }}>
                                 {track.locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4 text-muted-foreground" />}
                               </Button>
                                <Button size="icon" variant="ghost" className="w-6 h-6 hover:text-destructive" onClick={() => handleDeleteTrack(track.id)}>
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                           </div>
                       </div>
                   ))}
                   <div className="flex gap-2 pt-2">
                        <Button size="sm" variant="outline" className="w-full" onClick={() => handleAddTrack('video')}><PlusSquare className="w-4 h-4 mr-2"/> Video</Button>
                        <Button size="sm" variant="outline" className="w-full" onClick={() => handleAddTrack('audio')}><PlusSquare className="w-4 h-4 mr-2"/> Audio</Button>
                   </div>
                </div>
                <div ref={timelineContainerRef} className="flex-grow overflow-x-auto" onDoubleClick={handleSeek}>
                    <div className="relative h-full" style={{ width: `${totalDuration * PIXELS_PER_SECOND * zoom}px` }}>
                        {/* Time Ruler */}
                        <div className="h-6 flex items-center border-b">
                            {Array.from({ length: Math.ceil(totalDuration) }).map((_, i) => (
                                <div key={i} className="text-xs text-muted-foreground text-left border-l pl-1" style={{ width: `${PIXELS_PER_SECOND * zoom}px`}}>
                                {i % 5 === 0 ? `${i}s` : ''}
                                </div>
                            ))}
                        </div>
                        {/* Playhead */}
                        <div className="absolute top-0 h-full w-0.5 bg-red-500 z-20 pointer-events-none" style={{ left: `${currentTime * PIXELS_PER_SECOND * zoom}px` }} />

                        <div className="space-y-2 mt-2">
                          {tracks.map(track => (
                            <div key={track.id} className="h-12 bg-background/50 rounded-md relative">
                                {track.clips.map(clip => {
                                    const asset = assets.find(a => a.id === clip.assetId);
                                    return (
                                        <div
                                            key={clip.id}
                                            className={cn("absolute h-full bg-primary/30 border border-primary rounded-md p-1 overflow-hidden flex items-center group", 
                                                selectedClipId === clip.id && "ring-2 ring-accent z-10",
                                                activeTool === 'hand' && !track.locked && "cursor-move",
                                                activeTool === 'razor' && !track.locked && "cursor-crosshair",
                                                track.locked && "cursor-not-allowed"
                                            )}
                                            style={{
                                                left: `${clip.start * PIXELS_PER_SECOND * zoom}px`,
                                                width: `${(clip.end - clip.start) * PIXELS_PER_SECOND * zoom}px`,
                                            }}
                                            onClick={(e) => {
                                                if (activeTool === 'razor') {
                                                    handleRazorClick(e, clip);
                                                } else {
                                                    setSelectedClipId(clip.id);
                                                    setSelectedTransitionId(null);
                                                }
                                            }}
                                            onMouseDown={(e) => {
                                                if (activeTool === 'hand') {
                                                    handleClipMouseDown(e, clip, track);
                                                }
                                            }}
                                        >
                                            <div onMouseDown={(e) => handleTrimMouseDown(e, clip, track, 'start')} className="absolute left-0 top-0 h-full w-2 cursor-ew-resize z-20" />
                                            <p className="text-xs text-primary-foreground truncate pointer-events-none">{asset?.name}</p>
                                            <div onMouseDown={(e) => handleTrimMouseDown(e, clip, track, 'end')} className="absolute right-0 top-0 h-full w-2 cursor-ew-resize z-20" />
                                        </div>
                                    )
                                })}
                                {track.type === 'video' && transitions.map(t => {
                                    const fromClip = track.clips.find(c => c.id === t.fromClipId);
                                    if (!fromClip) return null;
                                    const startPos = fromClip.end * PIXELS_PER_SECOND * zoom;
                                    const width = t.duration * PIXELS_PER_SECOND * zoom;

                                    return (
                                        <div
                                            key={t.id}
                                            className={cn("absolute h-6 top-1/2 -translate-y-1/2 bg-accent/50 border-2 border-accent rounded-md p-1 flex items-center justify-center z-10 cursor-pointer",
                                             selectedTransitionId === t.id && "ring-2 ring-white"
                                            )}
                                            style={{ left: `${startPos - width/2}px`, width: `${width}px` }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedTransitionId(t.id);
                                                setSelectedClipId(null);
                                            }}
                                        >
                                            <p className="text-xs text-accent-foreground font-bold truncate">{availableTransitions.find(at => at.type === t.type)?.name}</p>
                                        </div>
                                    )
                                })}
                            </div>
                          ))}
                        </div>
                    </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function VideoDonPage() {
  return (
    <AuthGuard>
      <VideoDonContent />
    </AuthGuard>
  );
}
