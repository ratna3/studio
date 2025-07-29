
// src/app/video-don/page.tsx
'use client';

import React, { useState, useRef, useEffect, useCallback, MouseEvent as ReactMouseEvent } from 'react';
import { Header } from '@/components/layout/Header';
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
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AuthGuard } from '@/components/layout/AuthGuard';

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

interface EditorState {
  assets: Asset[];
  tracks: TimelineTrack[];
  totalDuration: number;
}


// --- Constants ---

const PIXELS_PER_SECOND = 60;
const INITIAL_TRACKS: TimelineTrack[] = [
  { id: 'v1', name: "Video 1", type: 'video', clips: [], visible: true, locked: false },
  { id: 'a1', name: "Audio 1", type: 'audio', clips: [], visible: true, locked: false },
];

function VideoDonContent() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [tracks, setTracks] = useState<TimelineTrack[]>(INITIAL_TRACKS);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(60); // 60 seconds default
  const [zoom, setZoom] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTool, setActiveTool] = useState<'hand' | 'razor'>('hand');

  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const programMonitorRef = useRef<HTMLVideoElement>(null);
  const timelineContainerRef = useRef<HTMLDivElement>(null);
  const playheadRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number>();

  const [isMovingClip, setIsMovingClip] = useState<{ clipId: string; startX: number; originalStart: number, trackId: string } | null>(null);
  const [isTrimmingClip, setIsTrimmingClip] = useState<{ clipId: string; handle: 'start' | 'end'; originalStart: number; originalEnd: number; originalClipStart: number; } | null>(null);
  
  const [history, setHistory] = useState<EditorState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isRestoringHistory = useRef(false);

  const selectedAsset = assets.find(a => a.id === selectedAssetId) || null;
  const selectedClip = tracks.flatMap(t => t.clips).find(c => c.id === selectedClipId) || null;

  const recordHistory = useCallback(() => {
    if (isRestoringHistory.current) return;
    const currentState: EditorState = {
        assets: JSON.parse(JSON.stringify(assets)),
        tracks: JSON.parse(JSON.stringify(tracks)),
        totalDuration,
    };
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(currentState);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
}, [assets, tracks, totalDuration, history, historyIndex]);

const restoreState = (state: EditorState) => {
    isRestoringHistory.current = true;
    setAssets(state.assets);
    setTracks(state.tracks);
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

useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.ctrlKey || e.metaKey) {
            if (e.key === 'z') { e.preventDefault(); handleUndo(); }
            if (e.key === 'y' || (e.shiftKey && e.key === 'z')) { e.preventDefault(); handleRedo(); }
        }
        if ((e.key === 'Delete' || e.key === 'Backspace') && selectedClipId) {
            handleDeleteClip(selectedClipId);
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
}, [selectedClipId, handleUndo, handleRedo]);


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

  const handleDeleteClip = (clipId: string) => {
    setTracks(prev => prev.map(track => ({
        ...track,
        clips: track.clips.filter(c => c.id !== clipId)
    })));
    setSelectedClipId(null);
    recordHistory();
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

  const updatePlaybackTime = useCallback(() => {
    const videoElement = programMonitorRef.current;
    if (isPlaying && videoElement) {
        setCurrentTime(videoElement.currentTime);
        animationFrameRef.current = requestAnimationFrame(updatePlaybackTime);
    }
  }, [isPlaying]);

  const handlePlayPause = useCallback(() => {
    const videoElement = programMonitorRef.current;
    if (!videoElement) return;

    if (isPlaying) {
      videoElement.pause();
      setIsPlaying(false);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    } else {
      videoElement.play().then(() => {
        setIsPlaying(true);
        animationFrameRef.current = requestAnimationFrame(updatePlaybackTime);
      }).catch(e => {
        console.error("Playback failed", e);
        setIsPlaying(false);
      });
    }
  }, [isPlaying, updatePlaybackTime]);

  const syncPlayhead = useCallback(() => {
    const videoElement = programMonitorRef.current;
    if (!videoElement) return;

    const activeVideoClip = tracks
        .filter(t => t.type === 'video' && t.visible)
        .flatMap(t => t.clips)
        .find(c => currentTime >= c.start && currentTime < c.end);

    const asset = activeVideoClip ? assets.find(a => a.id === activeVideoClip.assetId) : null;
    
    if (asset && asset.type === 'video') {
        if(videoElement.src !== asset.url) {
            videoElement.src = asset.url;
        }
        const timeWithinClip = currentTime - activeVideoClip.start + activeVideoClip.clipStart;
        if (Math.abs(videoElement.currentTime - timeWithinClip) > 0.15) {
            videoElement.currentTime = timeWithinClip;
        }
    } else {
        videoElement.src = "";
    }
  }, [assets, tracks, currentTime]);

  useEffect(() => {
    syncPlayhead();
  }, [currentTime, syncPlayhead]);

  useEffect(() => {
    const videoEl = programMonitorRef.current;
    if (!videoEl) return;
    const handleEnded = () => {
        setIsPlaying(false);
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    }
    videoEl.addEventListener('ended', handleEnded);
    return () => {
      videoEl.removeEventListener('ended', handleEnded);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, []);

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
    setIsMovingClip({ clipId: clip.id, startX: e.clientX, originalStart: clip.start, trackId: track.id });
  };

  const handleTrimMouseDown = (e: ReactMouseEvent, clip: TimelineClip, track: TimelineTrack, handle: 'start' | 'end') => {
    if (track.locked || activeTool !== 'hand') return;
    e.stopPropagation();
    setSelectedClipId(clip.id);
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
                        const newClipStart = Math.min(isTrimmingClip.originalClipStart + startDiff, asset.duration - 0.1);
                        if(isTrimmingClip.originalClipStart + startDiff < 0) return c;
                        return { ...c, start: newStart, clipStart: newClipStart };
                    } else { // handle === 'end'
                        const newEnd = Math.max(newTime, isTrimmingClip.originalStart + 0.1);
                        const newDuration = newEnd - c.start;
                        if (c.clipStart + newDuration > asset.duration) return c;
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
  
  const renderClipProperties = () => {
      if(!selectedClip) {
          return <div className="p-4 text-sm text-muted-foreground">Select a clip to see its properties.</div>
      }
      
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
      <Header />
      <div className="flex-grow flex flex-col pt-16">
        <main className="flex-grow flex flex-row gap-2 p-2" onMouseMove={handleTimelineMouseMove} onMouseUp={handleTimelineMouseUp} onMouseLeave={handleTimelineMouseUp}>
          {/* Left Panels */}
          <div className="flex flex-col w-1/4 gap-2">
            <Card className="flex-grow flex flex-col">
              <CardHeader className="flex-row items-center justify-between p-2 border-b">
                <CardTitle className="text-base">Media Bin</CardTitle>
                <Button size="icon" variant="ghost" className="w-8 h-8" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="w-4 h-4" />
                </Button>
              </CardHeader>
              <CardContent className="p-2 flex-grow overflow-y-auto space-y-1">
                {assets.length > 0 ? assets.map(renderAsset) : <p className="text-sm text-muted-foreground p-4 text-center">Import media to get started.</p>}
              </CardContent>
            </Card>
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
              <Card className="w-2/3">
                <CardHeader className="p-2 border-b">
                  <CardTitle className="text-base">Program</CardTitle>
                </CardHeader>
                <CardContent className="p-0 bg-black flex items-center justify-center aspect-video relative">
                  <video ref={programMonitorRef} className="w-full h-full" />
                  {/* Overlay for images and transformed videos */}
                   {tracks.filter(t => t.type === 'video' && t.visible).flatMap(t => t.clips).map(clip => {
                       const asset = assets.find(a => a.id === clip.assetId);
                       if (!asset || currentTime < clip.start || currentTime > clip.end) return null;
                       
                       const commonStyle: React.CSSProperties = {
                           position: 'absolute',
                           opacity: clip.properties.opacity / 100,
                           transform: `scale(${clip.properties.scale}) translate(${clip.properties.position.x}px, ${clip.properties.position.y}px)`,
                           width: '100%',
                           height: '100%',
                           objectFit: 'contain'
                       };

                       if(asset.type === 'image') {
                           return <img key={clip.id} src={asset.url} alt={asset.name} style={commonStyle} />
                       }

                       // For video transformations (handled by the main video element's CSS filters if needed)
                       // You could add a div overlay for filters here if needed
                       return null;
                   })}
                </CardContent>
              </Card>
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
              <CardHeader className="p-2 border-b flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                   <Button size="icon" variant="ghost" className="w-8 h-8" onClick={handleUndo} disabled={historyIndex <= 0}><Undo2 className="w-4 h-4" /></Button>
                   <Button size="icon" variant="ghost" className="w-8 h-8" onClick={handleRedo} disabled={historyIndex >= history.length - 1}><Redo2 className="w-4 h-4" /></Button>
                  <Button size="icon" variant="ghost" className="w-8 h-8" onClick={handlePlayPause}>
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </Button>
                  <Button size="icon" variant={activeTool === 'razor' ? 'secondary' : 'ghost'} className="w-8 h-8" onClick={() => setActiveTool('razor')}>
                    <Scissors className="w-4 h-4" />
                  </Button>
                   <Button size="icon" variant={activeTool === 'hand' ? 'secondary' : 'ghost'} className="w-8 h-8" onClick={() => setActiveTool('hand')}>
                    <Hand className="w-4 h-4" />
                  </Button>
                </div>
                <div>
                   <span className="text-sm font-mono tabular-nums">{new Date(currentTime * 1000).toISOString().substr(11, 8)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="icon" variant="ghost" className="w-8 h-8" onClick={() => setZoom(z => Math.min(z * 1.2, 5))}>
                    <ZoomIn className="w-4 h-4" />
                  </Button>
                   <Button size="icon" variant="ghost" className="w-8 h-8" onClick={() => setZoom(z => Math.max(z / 1.2, 0.2))}>
                    <ZoomOut className="w-4 h-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="w-8 h-8" disabled>
                    <Download className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0 flex-grow flex overflow-hidden">
                <div className="w-48 p-2 space-y-2 border-r overflow-y-auto">
                   {tracks.map(track => (
                       <div key={track.id} className="h-12 flex items-center gap-2 p-2 bg-muted/50 rounded-md">
                           <span className="font-bold text-sm truncate">{track.name}</span>
                           <Button size="icon" variant="ghost" className="w-6 h-6" onClick={() => { setTracks(tracks.map(t => t.id === track.id ? {...t, visible: !t.visible} : t)); recordHistory(); }}>
                             {track.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4 text-muted-foreground" />}
                           </Button>
                            <Button size="icon" variant="ghost" className="w-6 h-6" onClick={() => { setTracks(tracks.map(t => t.id === track.id ? {...t, locked: !t.locked} : t)); recordHistory(); }}>
                             {track.locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4 text-muted-foreground" />}
                           </Button>
                       </div>
                   ))}
                   <div className="flex gap-2">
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
                        <div ref={playheadRef} className="absolute top-0 h-full w-0.5 bg-red-500 z-10" style={{ left: `${currentTime * PIXELS_PER_SECOND * zoom}px` }} />

                        <div className="space-y-2 mt-2">
                          {tracks.map(track => (
                            <div key={track.id} className="h-12 bg-background/50 rounded-md relative">
                                {track.clips.map(clip => {
                                    const asset = assets.find(a => a.id === clip.assetId);
                                    return (
                                        <div
                                            key={clip.id}
                                            className={cn("absolute h-full bg-primary/30 border border-primary rounded-md p-1 overflow-hidden flex items-center group", 
                                                selectedClip?.id === clip.id && "ring-2 ring-accent z-10",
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
