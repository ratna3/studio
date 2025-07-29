
// src/app/video-don/page.tsx
'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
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
  Copy
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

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
  type: 'video' | 'audio';
  clips: TimelineClip[];
  visible: boolean;
  locked: boolean;
}

// --- Constants ---

const PIXELS_PER_SECOND = 60;
const INITIAL_TRACKS: TimelineTrack[] = [
  { id: 'v1', type: 'video', clips: [], visible: true, locked: false },
  { id: 'a1', type: 'audio', clips: [], visible: true, locked: false },
];

export default function VideoDonPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [tracks, setTracks] = useState<TimelineTrack[]>(INITIAL_TRACKS);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [selectedClip, setSelectedClip] = useState<TimelineClip | null>(null);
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
        };
      } else {
          newAsset.duration = 5; // Default 5s duration for images
          setAssets(prev => [...prev, newAsset]);
      }
    });
    toast({ title: `${files.length} file(s) added to media bin.` });
  };
  
  const handleAddToTimeline = (asset: Asset) => {
    const targetTrackType = asset.type === 'image' ? 'video' : asset.type;
    let targetTrack = tracks.find(t => t.type === targetTrackType && t.clips.length === 0);
    
    if(!targetTrack) {
        // If no empty track, find the first available track of the correct type
        targetTrack = tracks.find(t => t.type === targetTrackType);
        if(!targetTrack) {
            toast({ variant: 'destructive', title: 'No suitable track', description: `Please add a new ${targetTrackType} track.`});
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
  }
  
  const handleAddTrack = (type: 'video' | 'audio') => {
      const newTrack: TimelineTrack = {
          id: `${type.charAt(0)}${tracks.filter(t=>t.type === type).length + 1}`,
          type,
          clips: [],
          visible: true,
          locked: false
      };
      setTracks(prev => [...prev, newTrack]);
  }

  const renderAsset = (asset: Asset) => {
    const Icon = asset.type === 'video' ? Film : asset.type === 'audio' ? Music : ImageIcon;
    return (
      <Card
        key={asset.id}
        className={cn(
          'p-2 cursor-pointer hover:bg-muted',
          selectedAsset?.id === asset.id && 'bg-primary/20'
        )}
        onClick={() => setSelectedAsset(asset)}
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
    if (isPlaying && programMonitorRef.current) {
      setCurrentTime(programMonitorRef.current.currentTime);
      animationFrameRef.current = requestAnimationFrame(updatePlaybackTime);
    }
  }, [isPlaying]);

  const handlePlayPause = () => {
    if (isPlaying) {
      programMonitorRef.current?.pause();
      setIsPlaying(false);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    } else {
      programMonitorRef.current?.play();
      setIsPlaying(true);
      animationFrameRef.current = requestAnimationFrame(updatePlaybackTime);
    }
  };

  useEffect(() => {
    const videoEl = programMonitorRef.current;
    if (!videoEl) return;

    const handleTimeUpdate = () => setCurrentTime(videoEl.currentTime);
    const handleEnded = () => setIsPlaying(false);

    videoEl.addEventListener('timeupdate', handleTimeUpdate);
    videoEl.addEventListener('ended', handleEnded);

    return () => {
      videoEl.removeEventListener('timeupdate', handleTimeUpdate);
      videoEl.removeEventListener('ended', handleEnded);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  const handleSeek = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineContainerRef.current) return;
    const timelineRect = timelineContainerRef.current.getBoundingClientRect();
    const clickX = event.clientX - timelineRect.left;
    const newTime = (timelineContainerRef.current.scrollLeft + clickX) / (PIXELS_PER_SECOND * zoom);
    
    if (programMonitorRef.current) {
        programMonitorRef.current.currentTime = newTime;
        setCurrentTime(newTime);
    }
  };
  
  const renderClipProperties = () => {
      if(!selectedClip) {
          return <div className="p-4 text-sm text-muted-foreground">Select a clip to see its properties.</div>
      }
      
      const updateClipProperty = (prop: keyof TimelineClip['properties'], value: any) => {
          setSelectedClip(prev => prev ? {...prev, properties: {...prev.properties, [prop]: value}} : null);
          setTracks(tracks.map(t => ({...t, clips: t.clips.map(c => c.id === selectedClip.id ? {...c, properties: {...c.properties, [prop]: value}} : c)})));
      }

      return (
          <div className="p-4 space-y-4">
              <div>
                  <Label>Opacity ({selectedClip.properties.opacity}%)</Label>
                  <Slider value={[selectedClip.properties.opacity]} max={100} onValueChange={(v) => updateClipProperty('opacity', v[0])}/>
              </div>
              <div>
                  <Label>Scale ({selectedClip.properties.scale.toFixed(2)}x)</Label>
                  <Slider value={[selectedClip.properties.scale]} min={0.1} max={5} step={0.01} onValueChange={(v) => updateClipProperty('scale', v[0])}/>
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
        <main className="flex-grow flex flex-row gap-2 p-2">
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
                  {/* Overlay for images */}
                   {tracks.filter(t => t.type === 'video' && t.visible).flatMap(t => t.clips).map(clip => {
                       const asset = assets.find(a => a.id === clip.assetId);
                       if (!asset || asset.type !== 'image' || currentTime < clip.start || currentTime > clip.end) return null;
                       return (
                           <img
                            key={clip.id}
                            src={asset.url}
                            alt={asset.name}
                            style={{
                                position: 'absolute',
                                opacity: clip.properties.opacity / 100,
                                transform: `scale(${clip.properties.scale}) translate(${clip.properties.position.x}px, ${clip.properties.position.y}px)`,
                                width: '100%',
                                height: '100%',
                                objectFit: 'contain'
                            }}
                           />
                       )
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
                   <span className="text-sm font-mono tabular-nums">{new Date(currentTime * 1000).toISOString().substr(11, 11)}</span>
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
                           <span className="font-bold text-sm">{track.id.toUpperCase()}</span>
                           <Button size="icon" variant="ghost" className="w-6 h-6" onClick={() => setTracks(tracks.map(t => t.id === track.id ? {...t, visible: !t.visible} : t))}>
                             {track.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4 text-muted-foreground" />}
                           </Button>
                            <Button size="icon" variant="ghost" className="w-6 h-6" onClick={() => setTracks(tracks.map(t => t.id === track.id ? {...t, locked: !t.locked} : t))}>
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
                                            className={cn("absolute h-full bg-primary/30 border border-primary rounded-md p-1 overflow-hidden flex items-center group", selectedClip?.id === clip.id && "ring-2 ring-accent z-10")}
                                            style={{
                                                left: `${clip.start * PIXELS_PER_SECOND * zoom}px`,
                                                width: `${(clip.end - clip.start) * PIXELS_PER_SECOND * zoom}px`,
                                            }}
                                            onClick={() => setSelectedClip(clip)}
                                        >
                                            <p className="text-xs text-primary-foreground truncate pointer-events-none">{asset?.name}</p>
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
