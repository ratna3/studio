
// src/app/image-don/editor/page.tsx
'use client'

import { useState, useEffect, useRef, MouseEvent as ReactMouseEvent, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
  MenubarSub,
  MenubarSubTrigger,
  MenubarSubContent,
  MenubarCheckboxItem,
} from "@/components/ui/menubar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Move,
  Crop,
  Pen,
  Eraser,
  Pipette,
  Type,
  ZoomIn,
  ZoomOut,
  Layers,
  Eye,
  EyeOff,
  Trash2,
  PlusSquare,
  Copy,
  SlidersHorizontal,
  Hand,
  PaintBucket,
  Blend,
  Brush,
  AppWindow,
  File,
  Edit,
  Image as ImageIcon,
  BoxSelect,
  View,
  PenTool,
  Search,
  X,
  Undo2,
  Redo2,
  Scaling,
  Check,
  XCircle,
  Smile,
  Wand2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { motion } from 'framer-motion';
import { imageGeneration } from '@/ai/flows/image-generation';
import { findFont } from '@/ai/flows/font-finder';
import { useToast } from '@/hooks/use-toast';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { resizeImage } from '@/ai/flows/resize-image';
import { AuthGuard } from '@/components/layout/AuthGuard';
import { useAuth } from '@/hooks/useAuth';

const GUEST_AI_LIMIT = 5;
const GUEST_USAGE_KEY = 'guestImageDonUsage';

const selectionTools = [
  { icon: Move, name: 'Move', shortcut: 'V' },
  { icon: BoxSelect, name: 'Auto cut', shortcut: 'M' },
  { icon: Crop, name: 'Crop', shortcut: 'C' },
];

const paintingTools = [
    { icon: Brush, name: 'Brush', shortcut: 'B' },
    { icon: Pen, name: 'Pencil', shortcut: 'P' },
    { icon: Eraser, name: 'Eraser', shortcut: 'E' },
    { icon: PaintBucket, name: 'Paint Bucket', shortcut: 'G' },
    { icon: Pipette, name: 'Color Picker', shortcut: 'I' },
];

const textAndShapeTools = [
    { icon: Type, name: 'Text', shortcut: 'T' },
    { icon: PenTool, name: 'Pen Tool', shortcut: 'P' },
]

const creativeTools = [
    { icon: Smile, name: 'Stickers', shortcut: 'S' },
    { icon: Wand2, name: 'DON.ai', shortcut: 'A' },
];

const navigationTools = [
  { icon: Hand, name: 'Hand Tool', shortcut: 'H' },
  { icon: ZoomIn, name: 'Zoom In', shortcut: '+' },
  { icon: ZoomOut, name: 'Zoom Out', shortcut: '-' },
]

interface Layer {
  id: number;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  blendMode: string;
  type: 'image' | 'adjustment' | 'text' | 'drawing';
  canvasDataUrl?: string | null;
  x: number;
  y: number;
}

const initialLayers: Layer[] = [
    { id: 1, name: 'Background', visible: true, locked: true, opacity: 100, blendMode: 'Normal', type: 'image', x: 0, y: 0 },
];

const blendModes = [
    'Normal', 'Multiply', 'Screen', 'Overlay', 'Darken', 'Lighten', 'ColorDodge', 'ColorBurn', 'HardLight', 'SoftLight'
];

const initialFonts = [
  // Sans-serif
  "Arial", "Verdana", "Helvetica", "Inter", "Roboto", "Open Sans", "Lato", "Montserrat", "Poppins", "Raleway",
  // Serif
  "Times New Roman", "Georgia", "Garamond", "Playfair Display", "Merriweather", "Lora", "Abril Fatface",
  // Monospace
  "Courier New", "Lucida Console", "Monaco", "Space Grotesk",
  // Cursive / Handwriting
  "Brush Script MT", "Pacifico", "Caveat", "Sacramento", "Kaushan Script", "Dancing Script",
  // Display / Decorative
  "Bangers", "Press Start 2P", "Special Elite", "Black Ops One", "Lobster", "Oswald", "Anton", "Bebas Neue", "Ultra"
];

interface TextElement {
  id: number;
  content: string;
  x: number;
  y: number;
  fontFamily: string;
  color: string;
  fontSize: number;
  isEditing: boolean;
  layerId: number;
}

interface ImageAdjustments {
    brightness: number;
    contrast: number;
    hue: number;
    saturation: number;
    lightness: number;
}

const defaultAdjustments: ImageAdjustments = {
    brightness: 100,
    contrast: 100,
    hue: 0,
    saturation: 100,
    lightness: 0,
};

interface EditorState {
  imageUrl: string | null;
  textElements: TextElement[];
  layers: Layer[];
  adjustments: ImageAdjustments;
  canvasDimensions: { width: number; height: number };
}

type Point = { x: number; y: number };
type ActivePanel = 'layers' | 'text' | 'brightness-contrast' | 'hue-saturation' | 'resize' | 'brush' | 'stickers' | 'don-ai';

const socialMediaPresets = {
  'original': { width: 0, height: 0, name: 'Original Image Size' }, // Placeholder, will be replaced
  'instagram-post': { width: 1080, height: 1080, name: 'Instagram Post (1:1)' },
  'instagram-story': { width: 1080, height: 1920, name: 'Instagram Story (9:16)' },
  'facebook-post': { width: 1200, height: 630, name: 'Facebook Post' },
  'twitter-post': { width: 1024, height: 512, name: 'Twitter Post' },
};


function ImageEditorContent() {
    const [activeTool, setActiveTool] = useState('Move');
    const [activePanel, setActivePanel] = useState<ActivePanel>('layers');
    const [activeLayer, setActiveLayer] = useState(1);
    const [isSelecting, setIsSelecting] = useState(false);
    const [selectionRect, setSelectionRect] = useState<Point & { width: number; height: number } | null>(null);
    const [startPoint, setStartPoint] = useState<Point | null>(null);
    const [polygonPoints, setPolygonPoints] = useState<Point[]>([]);
    const [currentMousePos, setCurrentMousePos] = useState<Point | null>(null);
    const [loading, setLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState<string | null>(null);
    const { toast } = useToast();
    const { uid } = useAuth();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const canvasRef = useRef<HTMLDivElement>(null);
    const [fontSearchQuery, setFontSearchQuery] = useState("");
    const [availableFonts, setAvailableFonts] = useState(initialFonts);
    const [selectedFont, setSelectedFont] = useState("Arial");
    const [fontSize, setFontSize] = useState(24);
    const colorInputRef = useRef<HTMLInputElement>(null);
    const [_canvasDimensions, _setCanvasDimensions] = useState({ width: 800, height: 600 });
    const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });
    const [zoom, setZoom] = useState(1);
    const [selectedPreset, setSelectedPreset] = useState<string>('original');
    const drawingCanvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [brushColor, setBrushColor] = useState('#00FFFF');
    const [brushSize, setBrushSize] = useState(5);
    const [isMoving, setIsMoving] = useState(false);
    const [moveStart, setMoveStart] = useState<{ x: number, y: number, layerX: number, layerY: number } | null>(null);
    const mainCanvasContainerRef = useRef<HTMLDivElement>(null);
    const [isPanning, setIsPanning] = useState(false);
    const [panStart, setPanStart] = useState<{ x: number, y: number, scrollLeft: number, scrollTop: number } | null>(null);
    const [stickerSearchQuery, setStickerSearchQuery] = useState("");
    const [stickerResults, setStickerResults] = useState<string[]>([]);
    const [isStickerLoading, setIsStickerLoading] = useState(false);
    const [aiPrompt, setAiPrompt] = useState("");


    // State for Undo/Redo
    const [history, setHistory] = useState<EditorState[]>([]);
    const [historyIndex, setHistoryIndex] = useState(-1);

    const [_imageUrl, _setImageUrl] = useState<string | null>(null);
    const [_textElements, _setTextElements] = useState<TextElement[]>([]);
    const [_layers, _setLayers] = useState(initialLayers);
    const [_adjustments, _setAdjustments] = useState<ImageAdjustments>(defaultAdjustments);

    const imageUrl = _imageUrl;
    const textElements = _textElements;
    const layers = _layers;
    const adjustments = _adjustments;
    const canvasDimensions = _canvasDimensions;
    
    const getCurrentState = useCallback((): EditorState => {
        return {
            imageUrl,
            textElements,
            layers: layers.map(l => ({ ...l })),
            adjustments,
            canvasDimensions,
        };
    }, [imageUrl, textElements, layers, adjustments, canvasDimensions]);


    const pushToHistory = useCallback((newState: EditorState) => {
      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push(newState);
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    }, [history, historyIndex]);

    const recordHistory = useCallback(() => {
        pushToHistory(getCurrentState());
    }, [pushToHistory, getCurrentState]);
    
    const restoreState = useCallback((state: EditorState) => {
        _setImageUrl(state.imageUrl);
        _setTextElements(state.textElements);
        _setLayers(state.layers);
        _setAdjustments(state.adjustments);
        _setCanvasDimensions(state.canvasDimensions);
    }, []);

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
      _setImageUrl(null); // Start with a blank canvas
      pushToHistory(getCurrentState());
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

     useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey) {
                if (e.key === 'z') {
                    e.preventDefault();
                    handleUndo();
                } else if (e.key === 'y') {
                    e.preventDefault();
                    handleRedo();
                }
            }
             if (e.key === 'Escape') {
                if (polygonPoints.length > 0) {
                    setPolygonPoints([]);
                }
                 if (selectionRect) {
                    setSelectionRect(null);
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleUndo, handleRedo, polygonPoints, selectionRect]);

    useEffect(() => {
        if (['Brush', 'Pencil', 'Eraser', 'Pen Tool'].includes(activeTool)) {
            setActivePanel('brush');
        } else if (['Text'].includes(activeTool)) {
            setActivePanel('text');
        } else if (['Stickers'].includes(activeTool)) {
            setActivePanel('stickers');
        } else if (['DON.ai'].includes(activeTool)) {
            setActivePanel('don-ai');
        } else if (activePanel !== 'resize' && activePanel !== 'brightness-contrast' && activePanel !== 'hue-saturation') {
            setActivePanel('layers');
        }
    }, [activeTool, activePanel]);

    useEffect(() => {
        if (imageUrl) {
            const img = document.createElement('img');
            img.src = imageUrl;
            img.onload = () => {
                setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
                if (selectedPreset === 'original') {
                    _setCanvasDimensions({ width: img.naturalWidth, height: img.naturalHeight });
                }
            };
        }
    }, [imageUrl, selectedPreset]);

    const toggleLayerVisibility = (id: number) => {
      _setLayers(layers.map(layer => 
          layer.id === id ? { ...layer, visible: !layer.visible } : layer
      ));
    };
    
    const handleAddLayer = (type: 'drawing' | 'text' = 'drawing') => {
        const newLayer: Layer = {
            id: Date.now(),
            name: `${type === 'drawing' ? 'Drawing' : 'Text'} Layer ${layers.length + 1}`,
            visible: true,
            locked: false,
            opacity: 100,
            blendMode: 'Normal',
            type: type,
            canvasDataUrl: type === 'drawing' ? null : undefined,
            x: 0,
            y: 0,
        };
        _setLayers(prev => [...prev, newLayer]);
        setActiveLayer(newLayer.id);
        recordHistory();
    };

    const handleDeleteLayer = (id: number) => {
        const layerToDelete = layers.find(l => l.id === id);
        if (layerToDelete && layerToDelete.locked) {
            toast({ variant: 'destructive', title: 'Layer Locked', description: 'Cannot delete a locked layer.' });
            return;
        }
        _setLayers(layers.filter(layer => layer.id !== id));
        if (activeLayer === id) {
            setActiveLayer(1); // Set background as active
        }
        recordHistory();
    };


    const handleOpacityChange = (id: number, newOpacity: number[]) => {
      _setLayers(layers.map(layer => 
          layer.id === id ? { ...layer, opacity: newOpacity[0] } : layer
      ));
    }
    
    const handleFileOpen = () => {
      fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const newImageUrl = e.target?.result as string;
          const img = document.createElement('img');
          img.src = newImageUrl;
          img.onload = () => {
            const newImageDimensions = { width: img.naturalWidth, height: img.naturalHeight };
            _setCanvasDimensions(newImageDimensions);
            setImageDimensions(newImageDimensions);
            _setImageUrl(newImageUrl);
            setSelectedPreset('original');
            _setLayers(initialLayers);
            _setTextElements([]);
            const currentState = { imageUrl: newImageUrl, textElements: [], layers: initialLayers, adjustments: defaultAdjustments, canvasDimensions: newImageDimensions };
            pushToHistory(currentState);
          };
        };
        reader.readAsDataURL(file);
      }
    };

    const handleExport = () => {
        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = canvasDimensions.width;
        exportCanvas.height = canvasDimensions.height;
        const ctx = exportCanvas.getContext('2d');
        if (!ctx) return;
    
        // Draw background color or make it transparent
        ctx.fillStyle = '#FFFFFF'; // Or a background color from your state
        ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    
        const drawPromises = layers.filter(l => l.visible).map(layer => {
            return new Promise<void>(resolve => {
                if (layer.type === 'image' && (layer.name === 'Background' ? imageUrl : layer.canvasDataUrl)) {
                    const img = document.createElement('img');
                    img.src = (layer.name === 'Background' ? imageUrl : layer.canvasDataUrl)!;
                    img.onload = () => {
                        ctx.globalAlpha = layer.opacity / 100;
                        ctx.drawImage(img, layer.x, layer.y, canvasDimensions.width, canvasDimensions.height);
                        resolve();
                    };
                } else if (layer.type === 'drawing' && layer.canvasDataUrl) {
                    const img = document.createElement('img');
                    img.src = layer.canvasDataUrl;
                    img.onload = () => {
                        ctx.globalAlpha = layer.opacity / 100;
                        ctx.drawImage(img, layer.x, layer.y);
                        resolve();
                    };
                } else {
                    resolve();
                }
            });
        });
    
        Promise.all(drawPromises).then(() => {
            ctx.globalAlpha = 1; // Reset alpha
            // Draw text elements on top
            textElements.forEach(el => {
                const layer = layers.find(l => l.id === el.layerId);
                if (layer && layer.visible) {
                    ctx.font = `${el.fontSize}px ${el.fontFamily}`;
                    ctx.fillStyle = el.color;
                    ctx.globalAlpha = layer.opacity / 100;
                    ctx.fillText(el.content, el.x, el.y);
                }
            });
    
            const link = document.createElement('a');
            link.href = exportCanvas.toDataURL('image/png');
            link.download = 'edited-image.png';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    };

    const runAiSmartSelection = async (prompt: string, selection: (Point & { width: number; height: number; }) | null) => {
        if (!imageUrl) {
            toast({ variant: 'destructive', title: 'No Image', description: 'Please load an image first.' });
            return;
        }
        
        if (!uid) {
            let guestUsage = parseInt(localStorage.getItem(GUEST_USAGE_KEY) || '0', 10);
            if (guestUsage >= GUEST_AI_LIMIT) {
                toast({ variant: 'destructive', title: 'Guest Limit Reached', description: 'Please log in to continue using AI features.' });
                return;
            }
            localStorage.setItem(GUEST_USAGE_KEY, (guestUsage + 1).toString());
        }

        setLoading(true);
        setLoadingMessage("AI is processing your selection...");
    
        try {
            const result = await imageGeneration({
                prompt,
                photoDataUri: imageUrl,
                userId: uid ?? undefined,
            });
    
            if (result.media) {
                 const newLayer: Layer = {
                    id: Date.now(),
                    name: `Layer ${layers.length + 1}`,
                    visible: true,
                    locked: false,
                    opacity: 100,
                    blendMode: 'Normal',
                    type: 'image',
                    canvasDataUrl: result.media,
                    x: selection?.x ?? 0,
                    y: selection?.y ?? 0,
                };
                _setLayers(prev => [...prev, newLayer]);
                setActiveLayer(newLayer.id);
                recordHistory();
                toast({
                    title: 'Selection Complete!',
                    description: 'The selected subject has been added as a new layer.',
                });
            }
        } catch (error: any) {
            console.error("AI Smart Selection Error:", error);
            toast({ variant: "destructive", title: "AI Selection Failed", description: error.message });
        } finally {
            setLoading(false);
            setLoadingMessage(null);
            setSelectionRect(null);
        }
    };
    
    const handleApplyCrop = () => {
        if (!selectionRect || !imageUrl) return;

        const img = document.createElement('img');
        img.src = imageUrl;
        img.onload = () => {
            const tempCanvas = document.createElement('canvas');
            const ctx = tempCanvas.getContext('2d');
            if (!ctx) return;

            const scaleX = img.naturalWidth / canvasDimensions.width;
            const scaleY = img.naturalHeight / canvasDimensions.height;

            const cropX = selectionRect.x * scaleX;
            const cropY = selectionRect.y * scaleY;
            const cropWidth = selectionRect.width * scaleX;
            const cropHeight = selectionRect.height * scaleY;

            tempCanvas.width = cropWidth;
            tempCanvas.height = cropHeight;

            ctx.drawImage(img, cropX, cropY, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
            
            const croppedImageUrl = tempCanvas.toDataURL('image/png');

            _setImageUrl(croppedImageUrl);
            const newCanvasDimensions = { width: cropWidth, height: cropHeight };
            _setCanvasDimensions(newCanvasDimensions);
            setImageDimensions(newCanvasDimensions);
            
            // Also crop all drawing layers
            const newLayers = layers.map(layer => {
                if (layer.type === 'drawing' && layer.canvasDataUrl) {
                    const layerImg = document.createElement('img');
                    layerImg.src = layer.canvasDataUrl;
                    const layerCanvas = document.createElement('canvas');
                    const layerCtx = layerCanvas.getContext('2d');
                    if (layerCtx) {
                        layerCanvas.width = cropWidth;
                        layerCanvas.height = cropHeight;
                        layerCtx.drawImage(layerImg, cropX - layer.x, cropY - layer.y, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
                        return { ...layer, canvasDataUrl: layerCanvas.toDataURL('image/png'), x: 0, y: 0 };
                    }
                }
                return { ...layer, x: layer.x - cropX, y: layer.y - cropY };
            });
            _setLayers(newLayers);
            
            _setTextElements(prev => prev.map(el => ({ ...el, x: el.x - selectionRect.x, y: el.y - selectionRect.y })));

            recordHistory();

            setSelectionRect(null);
            toast({ title: 'Image Cropped', description: 'The image has been successfully cropped.' });
        };
    };

    const handleCancelCrop = () => {
        setSelectionRect(null);
    };

    const floodFill = (ctx: CanvasRenderingContext2D, startX: number, startY: number, fillColor: string) => {
        const startPos = { x: startX, y: startY };
        const pixelData = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
        const targetColor = getPixel(pixelData, startPos.x, startPos.y);
    
        if (areColorsEqual(targetColor, hexToRgba(fillColor))) return;
    
        const q = [startPos];
        
        while (q.length > 0) {
            const { x, y } = q.shift()!;
            const currentColor = getPixel(pixelData, x, y);
            if (areColorsEqual(currentColor, targetColor)) {
                setPixel(pixelData, x, y, hexToRgba(fillColor));
                if (x > 0) q.push({ x: x - 1, y });
                if (x < ctx.canvas.width - 1) q.push({ x: x + 1, y });
                if (y > 0) q.push({ x, y: y - 1 });
                if (y < ctx.canvas.height - 1) q.push({ x, y: y + 1 });
            }
        }
        ctx.putImageData(pixelData, 0, 0);
    }
    
    const getPixel = (pixelData: ImageData, x: number, y: number) => {
        if (x < 0 || y < 0 || x >= pixelData.width || y >= pixelData.height) {
            return [-1, -1, -1, -1]; // invalid color
        } else {
            const offset = (y * pixelData.width + x) * 4;
            return [
                pixelData.data[offset + 0],
                pixelData.data[offset + 1],
                pixelData.data[offset + 2],
                pixelData.data[offset + 3],
            ];
        }
    };
    
    const setPixel = (pixelData: ImageData, x: number, y: number, color: number[]) => {
        const offset = (y * pixelData.width + x) * 4;
        pixelData.data[offset + 0] = color[0];
        pixelData.data[offset + 1] = color[1];
        pixelData.data[offset + 2] = color[2];
        pixelData.data[offset + 3] = color[3];
    };

    const areColorsEqual = (color1: number[], color2: number[]) => {
        return color1[0] === color2[0] && color1[1] === color2[1] && color1[2] === color2[2] && color1[3] === color2[3];
    }
    
    const hexToRgba = (hex: string): number[] => {
        let r = 0, g = 0, b = 0;
        if (hex.length === 4) {
          r = parseInt(hex[1] + hex[1], 16);
          g = parseInt(hex[2] + hex[2], 16);
          b = parseInt(hex[3] + hex[3], 16);
        } else if (hex.length === 7) {
          r = parseInt(hex[1] + hex[2], 16);
          g = parseInt(hex[3] + hex[4], 16);
          b = parseInt(hex[5] + hex[6], 16);
        }
        return [r, g, b, 255];
      };

    const handleCanvasClick = (e: ReactMouseEvent<HTMLDivElement>) => {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        const x = Math.round((e.clientX - rect.left) / zoom);
        const y = Math.round((e.clientY - rect.top) / zoom);
    
        if (activeTool === 'Paint Bucket') {
            const layer = layers.find(l => l.id === activeLayer);
            if (!layer || layer.type !== 'drawing') {
                toast({ variant: 'destructive', title: 'Select a drawing layer', description: 'Paint bucket only works on drawing layers.'});
                return;
            }

            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = canvasDimensions.width;
            tempCanvas.height = canvasDimensions.height;
            const ctx = tempCanvas.getContext('2d');
            if (ctx && layer.canvasDataUrl) {
                const img = document.createElement('img');
                img.src = layer.canvasDataUrl;
                img.onload = () => {
                    ctx.drawImage(img, 0, 0);
                    floodFill(ctx, x, y, brushColor);
                    const newLayers = layers.map(l => l.id === activeLayer ? { ...l, canvasDataUrl: tempCanvas.toDataURL() } : l);
                    _setLayers(newLayers);
                    recordHistory();
                }
            } else if (ctx) {
                floodFill(ctx, x, y, brushColor);
                const newLayers = layers.map(l => l.id === activeLayer ? { ...l, canvasDataUrl: tempCanvas.toDataURL() } : l);
                _setLayers(newLayers);
                recordHistory();
            }
        } else if (activeTool === 'Color Picker') {
            const mainImageCanvas = document.createElement('canvas');
            mainImageCanvas.width = canvasDimensions.width;
            mainImageCanvas.height = canvasDimensions.height;
            const ctx = mainImageCanvas.getContext('2d', { willReadFrequently: true });
            if (ctx && imageUrl) {
                const img = document.createElement('img');
                img.src = imageUrl;
                img.onload = () => {
                    ctx.drawImage(img, 0, 0, canvasDimensions.width, canvasDimensions.height);
                    const pixel = ctx.getImageData(x, y, 1, 1).data;
                    const hex = `#${("000000" + ((pixel[0] << 16) | (pixel[1] << 8) | pixel[2]).toString(16)).slice(-6)}`;
                    setBrushColor(hex);
                    setActiveTool('Brush');
                    toast({title: 'Color Picked!', description: `Brush color set to ${hex}`});
                }
            }
        }
    };

    const handleMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
      if (!canvasRef.current) return;
      if (activeTool === 'Crop' && selectionRect) return;

      const rect = canvasRef.current.getBoundingClientRect();
      const x = (e.clientX - rect.left) / zoom;
      const y = (e.clientY - rect.top) / zoom;
      
      setStartPoint({ x, y });

      if (['Auto cut', 'Crop'].includes(activeTool)) {
          setIsSelecting(true);
          setSelectionRect({ x, y, width: 0, height: 0 });
      } else if (['Brush', 'Pencil', 'Eraser', 'Pen Tool'].includes(activeTool)) {
          let layer = layers.find(l => l.id === activeLayer);
          if (!layer || (layer.type !== 'drawing' && !layer.locked)) {
              const newLayerId = Date.now();
              const newLayer: Layer = {
                id: newLayerId,
                name: `Drawing Layer ${layers.length}`,
                visible: true,
                locked: false,
                opacity: 100,
                blendMode: 'Normal',
                type: 'drawing',
                canvasDataUrl: null,
                x: 0, y: 0
              };
              _setLayers(prev => [...prev, newLayer]);
              setActiveLayer(newLayerId);
              layer = newLayer;
          }
          if (layer.locked) {
            toast({ variant: 'destructive', title: 'Layer Locked', description: 'Cannot draw on a locked layer.' });
            return;
          }
          
          setIsDrawing(true);

          const ctx = drawingCanvasRef.current?.getContext('2d');
          if (ctx) {
            ctx.beginPath();
            ctx.moveTo(x, y);
          }
          
      } else if (activeTool === 'Text') {
          handleAddLayer('text');
          _setTextElements(prev => prev.map(el => ({ ...el, isEditing: false })));
          const newTextElement: TextElement = {
              id: Date.now(),
              content: 'Your Text Here',
              x: x,
              y: y,
              fontFamily: selectedFont,
              color: brushColor,
              fontSize: fontSize,
              isEditing: true,
              layerId: activeLayer
          };
          const newTextElements = [..._textElements, newTextElement];
          _setTextElements(newTextElements);
          recordHistory();
      } else if (activeTool === 'Move') {
          setIsMoving(true);
          const layer = layers.find(l => l.id === activeLayer);
          if (layer && !layer.locked) {
            setMoveStart({ x: e.clientX, y: e.clientY, layerX: layer.x, layerY: layer.y });
          } else {
            toast({ variant: 'destructive', title: 'Layer Locked', description: 'Cannot move a locked layer.' });
          }
      } else if (activeTool === 'Hand Tool') {
        setIsPanning(true);
        if (mainCanvasContainerRef.current) {
            setPanStart({
                x: e.clientX,
                y: e.clientY,
                scrollLeft: mainCanvasContainerRef.current.scrollLeft,
                scrollTop: mainCanvasContainerRef.current.scrollTop
            });
        }
      }
    };

    const handleMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
        if (!canvasRef.current) return;
        const rect = canvasRef.current.getBoundingClientRect();
        const currentX = (e.clientX - rect.left) / zoom;
        const currentY = (e.clientY - rect.top) / zoom;
        setCurrentMousePos({ x: currentX, y: currentY });

        if (isSelecting && startPoint) {
            const x = Math.min(startPoint.x, currentX);
            const y = Math.min(startPoint.y, currentY);
            const width = Math.abs(currentX - startPoint.x);
            const height = Math.abs(currentY - startPoint.y);
            setSelectionRect({ x, y, width, height });
        } else if (isDrawing && ['Brush', 'Pencil', 'Eraser', 'Pen Tool'].includes(activeTool)) {
            const ctx = drawingCanvasRef.current?.getContext('2d');
            if (ctx) {
                ctx.lineTo(currentX, currentY);
                if (activeTool === 'Eraser') {
                  ctx.globalCompositeOperation = 'destination-out';
                  ctx.strokeStyle = "rgba(0,0,0,1)"; 
                } else {
                  ctx.globalCompositeOperation = 'source-over';
                  ctx.strokeStyle = brushColor;
                }
                ctx.lineWidth = brushSize;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.stroke();
            }
        } else if (isMoving && moveStart) {
            const dx = (e.clientX - moveStart.x) / zoom;
            const dy = (e.clientY - moveStart.y) / zoom;
            _setLayers(layers.map(l => l.id === activeLayer ? { ...l, x: moveStart.layerX + dx, y: moveStart.layerY + dy } : l));
        } else if (isPanning && panStart && mainCanvasContainerRef.current) {
            const dx = e.clientX - panStart.x;
            const dy = e.clientY - panStart.y;
            mainCanvasContainerRef.current.scrollLeft = panStart.scrollLeft - dx;
            mainCanvasContainerRef.current.scrollTop = panStart.scrollTop - dy;
        }
    };
    
    const handleMouseUp = () => {
        if (isSelecting && selectionRect) {
            setIsSelecting(false);
            setStartPoint(null);
            if (activeTool === 'Auto cut') {
                runAiSmartSelection('Select the main subject within this area and make the background transparent.', selectionRect);
            }
            if (activeTool !== 'Crop') {
                setTimeout(() => setSelectionRect(null), 200);
            }
        } else if (isDrawing) {
            setIsDrawing(false);
            
            const ctx = drawingCanvasRef.current?.getContext('2d');
            if(ctx) {
               ctx.closePath();

               const activeLayerData = layers.find(l => l.id === activeLayer);
               const compositeCanvas = document.createElement('canvas');
               compositeCanvas.width = canvasDimensions.width;
               compositeCanvas.height = canvasDimensions.height;
               const compositeCtx = compositeCanvas.getContext('2d');
               
               if(compositeCtx) {
                   if(activeLayerData?.canvasDataUrl) {
                       const img = new window.Image();
                       img.src = activeLayerData.canvasDataUrl;
                       img.onload = () => {
                           compositeCtx.drawImage(img, 0, 0);
                           compositeCtx.drawImage(drawingCanvasRef.current!, 0, 0);
                           const newLayers = layers.map(l => l.id === activeLayer ? {...l, canvasDataUrl: compositeCanvas.toDataURL()} : l);
                           _setLayers(newLayers);
                           ctx.clearRect(0,0, canvasDimensions.width, canvasDimensions.height);
                           recordHistory();
                       }
                   } else {
                       compositeCtx.drawImage(drawingCanvasRef.current!, 0, 0);
                       const newLayers = layers.map(l => l.id === activeLayer ? {...l, canvasDataUrl: compositeCanvas.toDataURL()} : l);
                       _setLayers(newLayers);
                       ctx.clearRect(0,0, canvasDimensions.width, canvasDimensions.height);
                       recordHistory();
                   }
               }
            }
        } else if (isMoving) {
            setIsMoving(false);
            setMoveStart(null);
            recordHistory();
        } else if (isPanning) {
            setIsPanning(false);
            setPanStart(null);
        }
    };

    const handleFontSearch = async () => {
      if (!fontSearchQuery) return;
      setLoading(true);
      setLoadingMessage(`Searching for font: ${fontSearchQuery}...`);
      try {
        const result = await findFont({ query: fontSearchQuery });
        if (result.fontFamily && result.url) {
          const fontFace = new FontFace(result.fontFamily, `url(${result.url})`);
          await fontFace.load();
          document.fonts.add(fontFace);
          if (!availableFonts.includes(result.fontFamily)) {
            setAvailableFonts(prev => [...prev, result.fontFamily].sort());
          }
          setSelectedFont(result.fontFamily);
          toast({ title: "Font loaded!", description: `${result.fontFamily} is now available.` });
        } else {
          toast({ variant: 'destructive', title: 'Font not found', description: 'Could not find an open-source version of this font.' });
        }
      } catch (error) {
        console.error("Error finding font:", error);
        toast({ variant: 'destructive', title: 'AI Font Search Failed', description: 'Could not process the font search.' });
      } finally {
        setLoading(false);
        setLoadingMessage(null);
      }
    };

    const handleStickerSearch = async () => {
        if (!stickerSearchQuery) return;
        
        if (!uid) {
            let guestUsage = parseInt(localStorage.getItem(GUEST_USAGE_KEY) || '0', 10);
            if (guestUsage >= GUEST_AI_LIMIT) {
                toast({ variant: 'destructive', title: 'Guest Limit Reached', description: 'Please log in to continue using AI features.' });
                return;
            }
            localStorage.setItem(GUEST_USAGE_KEY, (guestUsage + 1).toString());
        }

        setIsStickerLoading(true);
        setStickerResults([]);
        try {
            const result = await imageGeneration({ 
                prompt: `A high-quality, professional, anime style sticker of a ${stickerSearchQuery} with a transparent background`,
                userId: uid ?? undefined
            });
            if (result.media) {
                setStickerResults([result.media]); // For now, just show one result
            }
        } catch (error: any) {
            console.error("Error generating sticker:", error);
            toast({ variant: 'destructive', title: 'Sticker Generation Failed', description: error.message });
        } finally {
            setIsStickerLoading(false);
        }
    };
    
    const handleAddStickerLayer = (stickerUrl: string) => {
        const newLayer: Layer = {
            id: Date.now(),
            name: `Sticker ${stickerSearchQuery}`,
            visible: true,
            locked: false,
            opacity: 100,
            blendMode: 'Normal',
            type: 'image',
            canvasDataUrl: stickerUrl,
            x: 50,
            y: 50,
        };
        _setLayers(prev => [...prev, newLayer]);
        setActiveLayer(newLayer.id);
        recordHistory();
        toast({ title: 'Sticker Added!', description: 'The sticker has been added as a new layer.' });
    };

  const handleTextChange = (id: number, newContent: string) => {
    _setTextElements(prev => prev.map(el => el.id === id ? { ...el, content: newContent } : el));
  };

  const handleTextBlur = (id: number) => {
    _setTextElements(prev => prev.map(el => el.id === id ? { ...el, isEditing: false } : el));
    recordHistory();
  };

  const handleTextPropertyChange = (prop: 'fontFamily' | 'fontSize' | 'color', value: string | number) => {
      const activeTextLayer = layers.find(l => l.id === activeLayer && l.type === 'text');
      if (activeTextLayer) {
        _setTextElements(prev => prev.map(el => {
            if (el.layerId === activeLayer) {
                return { ...el, [prop]: value };
            }
            return el;
        }));
        if(prop === 'fontFamily' && typeof value === 'string') setSelectedFont(value);
        if(prop === 'fontSize' && typeof value === 'number') setFontSize(value);
        if(prop === 'color' && typeof value === 'string') setBrushColor(value);
        recordHistory();
      } else {
        toast({variant: 'destructive', title: "Select a text layer", description: "You can only change text properties for an active text layer."});
      }
  }


  const renderCanvasOverlays = () => {
      let strokeStyle = 'hsl(var(--primary))';
      if (activeTool === 'Crop') { strokeStyle = 'hsl(var(--accent))'; }

      return (
        <>
            <svg className="absolute top-0 left-0 w-full h-full pointer-events-none z-10">
            {selectionRect && ( <rect x={selectionRect.x} y={selectionRect.y} width={selectionRect.width} height={selectionRect.height} fill="rgba(0,0,0,0.3)" stroke={strokeStyle} strokeWidth="1" strokeDasharray="4 2" /> )}
            </svg>
            {activeTool === 'Crop' && selectionRect && (
                <div className="absolute z-20 pointer-events-auto" style={{ left: selectionRect.x, top: selectionRect.y + selectionRect.height + 10 }}>
                    <div className="flex gap-2">
                        <Button size="sm" onClick={handleApplyCrop}><Check className="mr-1"/> Apply</Button>
                        <Button size="sm" variant="secondary" onClick={handleCancelCrop}><XCircle className="mr-1"/> Cancel</Button>
                    </div>
                </div>
            )}
        </>
      );
  };
  
  const handleAdjustmentChange = (key: keyof ImageAdjustments, value: number) => {
    _setAdjustments(prev => ({...prev, [key]: value}));
  }
  
  const handlePresetSelect = (presetKey: string) => {
    setSelectedPreset(presetKey);
    if (presetKey === 'original') {
        if(imageUrl) {
            const img = document.createElement('img');
            img.src = imageUrl;
            img.onload = () => {
                _setCanvasDimensions({ width: img.naturalWidth, height: img.naturalHeight });
                recordHistory();
            }
        }
    } else {
        const preset = socialMediaPresets[presetKey as keyof typeof socialMediaPresets];
        if (preset) {
            _setCanvasDimensions({ width: preset.width, height: preset.height });
            recordHistory();
        }
    }
  };

  const handleApplyResize = async () => {
    if (!imageUrl) return;

    setLoading(true);
    setLoadingMessage("Resizing image with AI...");
    try {
        const result = await resizeImage({
            photoDataUri: imageUrl,
            width: imageDimensions.width,
            height: imageDimensions.height,
        });

        if (result.media) {
            _setImageUrl(result.media);
            _setCanvasDimensions({ width: imageDimensions.width, height: imageDimensions.height });
            recordHistory();
            toast({
                title: 'Image Resized!',
                description: 'The image has been resized successfully.',
            });
        }
    } catch (error) {
        console.error("Error resizing image:", error);
        toast({
            variant: 'destructive',
            title: 'Image Resize Failed',
            description: 'Could not process the image resize.',
        });
    } finally {
        setLoading(false);
        setLoadingMessage(null);
    }
};

  const handleZoom = (direction: 'in' | 'out') => {
    if (direction === 'in') {
      setZoom(prev => Math.min(prev * 1.2, 5));
    } else {
      setZoom(prev => Math.max(prev / 1.2, 0.1));
    }
  };

  const handleAiGeneration = async (mode: 'generate' | 'modify' | 'variation') => {
    if (!uid) {
        let guestUsage = parseInt(localStorage.getItem(GUEST_USAGE_KEY) || '0', 10);
        if (guestUsage >= GUEST_AI_LIMIT) {
            toast({ variant: 'destructive', title: 'Guest Limit Reached', description: 'Please log in to continue using AI features.' });
            return;
        }
        localStorage.setItem(GUEST_USAGE_KEY, (guestUsage + 1).toString());
    }
    
    setLoading(true);
    setLoadingMessage("DON.ai is thinking...");
    
    let genPrompt = aiPrompt;
    let photoDataUri: string | undefined = undefined;

    if(mode === 'modify') {
        if(!imageUrl) {
            toast({ variant: 'destructive', title: 'No Image', description: 'Please load an image to modify.' });
            setLoading(false);
            return;
        }
        photoDataUri = imageUrl;
    } else if (mode === 'variation') {
        if(!imageUrl) {
            toast({ variant: 'destructive', title: 'No Image', description: 'Please load an image to create variations.' });
            setLoading(false);
            return;
        }
        photoDataUri = imageUrl;
        genPrompt = `Generate a creative variation of this image, inspired by the following keywords: ${aiPrompt || 'artistic, detailed'}`;
    }

    try {
        const result = await imageGeneration({ prompt: genPrompt, photoDataUri, userId: uid ?? undefined });
        if(result.media) {
            if(mode === 'generate') {
                const img = document.createElement('img');
                img.src = result.media;
                img.onload = () => {
                    _setImageUrl(result.media);
                    _setCanvasDimensions({ width: img.naturalWidth, height: img.naturalHeight});
                    recordHistory();
                }
            } else {
                 _setImageUrl(result.media);
                 recordHistory();
            }
            toast({ title: 'AI Generation Complete!' });
        }
    } catch (error: any) {
        console.error("Error with AI generation:", error);
        toast({ variant: 'destructive', title: 'AI Generation Failed', description: error.message });
    } finally {
        setLoading(false);
        setLoadingMessage(null);
    }
  };


  const renderRightPanel = () => {
    switch(activePanel) {
      case 'don-ai':
        return (
          <Card className="flex-grow rounded-none border-0 shadow-none">
            <CardHeader className="p-4 flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Wand2 /> DON.ai Generator
              </CardTitle>
            </CardHeader>
            <Separator />
            <CardContent className="p-4 space-y-4">
              <Textarea
                placeholder="Describe what you want to create or modify..."
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                rows={5}
                className="bg-background"
              />
              <div className="space-y-2">
                 <Button className="w-full" onClick={() => handleAiGeneration('generate')} disabled={loading || !aiPrompt}>Generate New Image</Button>
                 <Button className="w-full" variant="secondary" onClick={() => handleAiGeneration('modify')} disabled={loading || !imageUrl || !aiPrompt}>Modify with Prompt</Button>
                 <Button className="w-full" variant="outline" onClick={() => handleAiGeneration('variation')} disabled={loading || !imageUrl}>Create Variation</Button>
              </div>
            </CardContent>
          </Card>
        );

      case 'stickers':
        return (
          <Card className="flex-grow rounded-none border-0 shadow-none">
            <CardHeader className="p-4 flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Smile /> Stickers
              </CardTitle>
            </CardHeader>
            <Separator />
            <CardContent className="p-4 space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="e.g., 'cool anime cat'"
                  value={stickerSearchQuery}
                  onChange={(e) => setStickerSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleStickerSearch()}
                />
                <Button size="icon" onClick={handleStickerSearch} disabled={isStickerLoading}>
                  {isStickerLoading ? <LoadingSpinner /> : <Search />}
                </Button>
              </div>
              <ScrollArea className="h-[calc(100vh-450px)]">
                <div className="grid grid-cols-2 gap-2">
                    {stickerResults.map((stickerUrl, index) => (
                        <div key={index} className="relative aspect-square cursor-pointer" onClick={() => handleAddStickerLayer(stickerUrl)}>
                            <Image src={stickerUrl} alt={`Sticker ${index + 1}`} layout="fill" objectFit="contain" className="bg-muted/20 rounded-md" />
                        </div>
                    ))}
                </div>
                {isStickerLoading && (
                    <div className="flex justify-center items-center py-8">
                        <LoadingSpinner />
                    </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        );

      case 'brush':
        return (
          <Card className="flex-grow rounded-none border-0 shadow-none">
            <CardHeader className="p-4 flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Brush /> Brush Options
              </CardTitle>
            </CardHeader>
            <Separator />
            <CardContent className="p-4 space-y-4">
              <div className="space-y-2">
                <Label>Brush Size ({brushSize}px)</Label>
                <Slider value={[brushSize]} onValueChange={(v) => setBrushSize(v[0])} min={1} max={100} step={1} />
              </div>
              <div className="space-y-2">
                <Label>Stroke Width ({brushSize}px)</Label>
                <Slider value={[brushSize]} onValueChange={(v) => setBrushSize(v[0])} min={1} max={100} step={1} />
              </div>
               <div>
                  <Label>Color</Label>
                  <div className="w-full h-10 rounded-md border border-input" style={{ backgroundColor: brushColor }} onClick={() => colorInputRef.current?.click()} />
                  <input ref={colorInputRef} type="color" value={brushColor} onChange={(e) => setBrushColor(e.target.value)} className="absolute invisible" />
              </div>
            </CardContent>
          </Card>
        );

      case 'text':
        return (
          <Card className="flex-grow rounded-none border-0 shadow-none">
            <CardHeader className="p-4 flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Type /> Text Options
              </CardTitle>
            </CardHeader>
            <Separator/>
            <CardContent className="p-4 space-y-4">
                <div>
                  <Label>Font Family</Label>
                   <Select value={selectedFont} onValueChange={(v) => handleTextPropertyChange('fontFamily', v)}>
                      <SelectTrigger><SelectValue placeholder="Select a font" style={{ fontFamily: selectedFont }}/></SelectTrigger>
                      <SelectContent>
                        {availableFonts.sort().map(font => ( <SelectItem key={font} value={font} style={{ fontFamily: font }}>{font}</SelectItem> ))}
                      </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                  <Label>Font Size ({fontSize}px)</Label>
                  <Slider value={[fontSize]} onValueChange={(v) => handleTextPropertyChange('fontSize', v[0])} min={8} max={128} step={1} />
                </div>
                <div className="space-y-2">
                  <Label>Find New Font</Label>
                  <div className="flex gap-2">
                    <Input placeholder="e.g., 'Roboto'" value={fontSearchQuery} onChange={(e) => setFontSearchQuery(e.target.value)} />
                    <Button size="icon" onClick={handleFontSearch} disabled={loading}><Search/></Button>
                  </div>
                </div>
                 <div>
                    <Label>Color</Label>
                    <div className="w-full h-10 rounded-md border border-input" style={{ backgroundColor: brushColor }} onClick={() => colorInputRef.current?.click()} />
                    <input ref={colorInputRef} type="color" value={brushColor} onChange={(e) => handleTextPropertyChange('color', e.target.value)} className="absolute invisible" />
                  </div>
            </CardContent>
          </Card>
        );
      
      case 'resize':
         return (
          <Card className="flex-grow rounded-none border-0 shadow-none">
            <CardHeader className="p-4 flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2"><Scaling /> Resize</CardTitle>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setActivePanel('layers')}><X /></Button>
            </CardHeader>
            <Separator />
            <CardContent className="p-4 space-y-6">
                 <div className="space-y-2">
                    <Label>Presets</Label>
                    <Select value={selectedPreset} onValueChange={handlePresetSelect}>
                      <SelectTrigger><SelectValue placeholder="Select a preset..." /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(socialMediaPresets).map(([key, preset]) => (
                            <SelectItem key={key} value={key}>{preset.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                </div>
                <Separator/>
                <div className="space-y-2">
                  <Label>Canvas Dimensions</Label>
                  <div className="flex gap-2">
                     <Input type="number" placeholder="Width" value={canvasDimensions.width} onChange={e => _setCanvasDimensions(d => ({...d, width: parseInt(e.target.value) || 0}))} onBlur={recordHistory} />
                     <Input type="number" placeholder="Height" value={canvasDimensions.height} onChange={e => _setCanvasDimensions(d => ({...d, height: parseInt(e.target.value) || 0}))} onBlur={recordHistory} />
                  </div>
                </div>
                <div className="space-y-2">
                    <Label>Image Dimensions</Label>
                    <div className="flex gap-2">
                        <Input type="number" placeholder="Width" value={imageDimensions.width} onChange={e => setImageDimensions(d => ({ ...d, width: parseInt(e.target.value) || 0 }))} />
                        <Input type="number" placeholder="Height" value={imageDimensions.height} onChange={e => setImageDimensions(d => ({ ...d, height: parseInt(e.target.value) || 0 }))} />
                    </div>
                    <Button onClick={handleApplyResize} disabled={loading || !imageUrl} className="w-full mt-2">
                        Apply Image Resize
                    </Button>
                </div>
            </CardContent>
          </Card>
        );


      case 'brightness-contrast':
        return (
          <Card className="flex-grow rounded-none border-0 shadow-none">
            <CardHeader className="p-4 flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2"><SlidersHorizontal /> Brightness/Contrast</CardTitle>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setActivePanel('layers')}><X /></Button>
            </CardHeader>
            <Separator />
            <CardContent className="p-4 space-y-6">
                <div className="space-y-2">
                    <Label>Brightness ({adjustments.brightness}%)</Label>
                    <Slider value={[adjustments.brightness]} onValueChange={(v) => handleAdjustmentChange('brightness', v[0])} max={200} step={1} onValueCommit={recordHistory} />
                </div>
                 <div className="space-y-2">
                    <Label>Contrast ({adjustments.contrast}%)</Label>
                    <Slider value={[adjustments.contrast]} onValueChange={(v) => handleAdjustmentChange('contrast', v[0])} max={200} step={1} onValueCommit={recordHistory} />
                </div>
            </CardContent>
          </Card>
        );

      case 'hue-saturation':
         return (
          <Card className="flex-grow rounded-none border-0 shadow-none">
            <CardHeader className="p-4 flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2"><SlidersHorizontal /> Hue/Saturation</CardTitle>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setActivePanel('layers')}><X /></Button>
            </CardHeader>
            <Separator />
            <CardContent className="p-4 space-y-6">
                <div className="space-y-2">
                    <Label>Hue ({adjustments.hue}°)</Label>
                    <Slider value={[adjustments.hue]} onValueChange={(v) => handleAdjustmentChange('hue', v[0])} max={360} step={1} onValueCommit={recordHistory} />
                </div>
                 <div className="space-y-2">
                    <Label>Saturation ({adjustments.saturation}%)</Label>
                    <Slider value={[adjustments.saturation]} onValueChange={(v) => handleAdjustmentChange('saturation', v[0])} max={200} step={1} onValueCommit={recordHistory} />
                </div>
                 <div className="space-y-2">
                    <Label>Lightness ({adjustments.lightness}%)</Label>
                    <Slider value={[adjustments.lightness]} onValueChange={(v) => handleAdjustmentChange('lightness', v[0])} min={-100} max={100} step={1} onValueCommit={recordHistory} />
                </div>
            </CardContent>
          </Card>
        );

      case 'layers':
      default:
        return (
          <Card className="flex-grow rounded-none border-0 shadow-none">
            <CardHeader className="p-4"><CardTitle className="text-lg flex items-center gap-2"><Layers /> Layers</CardTitle></CardHeader>
            <Separator/>
            <CardContent className="p-2 space-y-2">
               <div className="flex items-center justify-between">
                   <select className="bg-input border-border rounded-md text-sm px-2 py-1">
                      {blendModes.map(mode => <option key={mode} value={mode}>{mode}</option>)}
                   </select>
                   <div className="flex items-center gap-2">
                      <Label htmlFor="opacity" className="text-sm">Opacity</Label>
                      <Slider id="opacity" value={[layers.find(l => l.id === activeLayer)?.opacity ?? 100]} max={100} step={1} className="w-24" onValueChange={(value) => handleOpacityChange(activeLayer, value)} onValueCommit={() => recordHistory()} />
                   </div>
               </div>
            </CardContent>
            <Separator/>
            <CardContent className="p-0">
              <ScrollArea className="h-[calc(100vh-350px)]">
                <div className="p-2 space-y-1">
                  {layers.slice().reverse().map(layer => (
                       <div key={layer.id} className={cn("flex items-center gap-2 p-2 rounded-md cursor-pointer", activeLayer === layer.id ? 'bg-primary/20' : 'hover:bg-muted/50')} onClick={() => setActiveLayer(layer.id)}>
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => {e.stopPropagation(); toggleLayerVisibility(layer.id);}}>
                              {layer.visible ? <Eye className="h-4 w-4"/> : <EyeOff className="h-4 w-4 text-muted-foreground"/>}
                          </Button>
                          <div className="w-12 h-8 bg-muted rounded-sm border border-border relative overflow-hidden flex items-center justify-center">
                              {layer.type === 'image' && layer.name === 'Background' && imageUrl && <Image src={imageUrl} alt={layer.name} fill style={{objectFit: "cover"}} />}
                              {layer.type === 'image' && layer.canvasDataUrl && <Image src={layer.canvasDataUrl} alt={layer.name} fill style={{objectFit: "contain"}} />}
                              {layer.type === 'drawing' && layer.canvasDataUrl && <Image src={layer.canvasDataUrl} alt={layer.name} fill style={{objectFit: "contain"}} />}
                              {layer.type === 'text' && <Type className="w-6 h-6 text-muted-foreground"/>}
                              {layer.type === 'adjustment' && <SlidersHorizontal className="w-6 h-6 text-muted-foreground"/>}
                          </div>
                          <span className="flex-grow text-sm truncate">{layer.name}</span>
                      </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
             <Separator/>
              <div className="p-2 flex justify-around items-center">
                  <Button variant="ghost" size="icon" title="New Layer" onClick={() => handleAddLayer('drawing')}><PlusSquare/></Button>
                  <Button variant="ghost" size="icon" title="Duplicate Layer"><Copy/></Button>
                  <Button variant="ghost" size="icon" title="Adjustments"><SlidersHorizontal/></Button>
                  <Button variant="ghost" size="icon" title="Delete Layer" className="hover:text-destructive" onClick={() => handleDeleteLayer(activeLayer)}><Trash2/></Button>
              </div>
          </Card>
        );
    }
  }
  
  const canvasStyle: React.CSSProperties = {
    width: `${canvasDimensions.width}px`,
    height: `${canvasDimensions.height}px`,
    transform: `scale(${zoom})`,
    filter: `
      brightness(${adjustments.brightness}%)
      contrast(${adjustments.contrast}%)
      saturate(${adjustments.saturation}%)
      hue-rotate(${adjustments.hue}deg)
    `,
  };

  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
      <div className="flex-grow flex flex-col pt-16">
        <div className="absolute top-20 left-0 right-0 z-40 bg-card/80 border-b border-border px-4">
           <Menubar className="border-none bg-transparent p-0">
              <MenubarMenu>
                <MenubarTrigger><File className="mr-2"/>File</MenubarTrigger>
                <MenubarContent>
                  <MenubarItem>New <MenubarShortcut>Ctrl+N</MenubarShortcut></MenubarItem>
                  <MenubarItem onClick={handleFileOpen}>Open <MenubarShortcut>Ctrl+O</MenubarShortcut></MenubarItem>
                  <MenubarSeparator />
                  <MenubarItem>Save <MenubarShortcut>Ctrl+S</MenubarShortcut></MenubarItem>
                  <MenubarItem>Save As... <MenubarShortcut>Ctrl+Shift+S</MenubarShortcut></MenubarItem>
                  <MenubarSeparator />
                  <MenubarSub>
                    <MenubarSubTrigger>Export</MenubarSubTrigger>
                    <MenubarSubContent>
                      <MenubarItem onClick={handleExport}>Export as PNG</MenubarItem>
                      <MenubarItem>Export as JPG</MenubarItem>
                      <MenubarItem>Export as SVG</MenubarItem>
                    </MenubarSubContent>
                  </MenubarSub>
                </MenubarContent>
              </MenubarMenu>
              <MenubarMenu>
                <MenubarTrigger><Edit className="mr-2"/>Edit</MenubarTrigger>
                 <MenubarContent>
                  <MenubarItem onClick={handleUndo} disabled={historyIndex <= 0}>Undo <MenubarShortcut>Ctrl+Z</MenubarShortcut></MenubarItem>
                  <MenubarItem onClick={handleRedo} disabled={historyIndex >= history.length - 1}>Redo <MenubarShortcut>Ctrl+Y</MenubarShortcut></MenubarItem>
                  <MenubarSeparator />
                  <MenubarItem>Cut</MenubarItem>
                   <MenubarItem>Copy</MenubarItem>
                   <MenubarItem>Paste</MenubarItem>
                   <MenubarSeparator/>
                   <MenubarItem>Free Transform <MenubarShortcut>Ctrl+T</MenubarShortcut></MenubarItem>
                </MenubarContent>
              </MenubarMenu>
              <MenubarMenu>
                <MenubarTrigger><ImageIcon className="mr-2"/>Image</MenubarTrigger>
                 <MenubarContent>
                    <MenubarSub>
                        <MenubarSubTrigger>Adjustments</MenubarSubTrigger>
                        <MenubarSubContent>
                             <MenubarItem onClick={() => setActivePanel('brightness-contrast')}>Brightness/Contrast</MenubarItem>
                             <MenubarItem disabled>Levels</MenubarItem>
                             <MenubarItem disabled>Curves</MenubarItem>
                             <MenubarItem onClick={() => setActivePanel('hue-saturation')}>Hue/Saturation</MenubarItem>
                        </MenubarSubContent>
                    </MenubarSub>
                    <MenubarItem onClick={() => setActivePanel('resize')}>Image / Canvas Size</MenubarItem>
                </MenubarContent>
              </MenubarMenu>
               <MenubarMenu>
                <MenubarTrigger><Layers className="mr-2"/>Layer</MenubarTrigger>
                 <MenubarContent>
                  <MenubarItem onClick={() => handleAddLayer('drawing')}>New Drawing Layer</MenubarItem>
                  <MenubarItem onClick={() => handleAddLayer('text')}>New Text Layer</MenubarItem>
                  <MenubarItem>Duplicate Layer</MenubarItem>
                  <MenubarSeparator />
                  <MenubarItem onClick={() => handleDeleteLayer(activeLayer)}>Delete Layer</MenubarItem>
                  <MenubarSeparator />
                  <MenubarItem>Create Clipping Mask</MenubarItem>
                </MenubarContent>
              </MenubarMenu>
               <MenubarMenu>
                <MenubarTrigger><BoxSelect className="mr-2"/>Select</MenubarTrigger>
                 <MenubarContent>
                  <MenubarItem disabled>Select All <MenubarShortcut>Ctrl+A</MenubarShortcut></MenubarItem>
                  <MenubarItem disabled>Deselect <MenubarShortcut>Ctrl+D</MenubarShortcut></MenubarItem>
                  <MenubarItem disabled>Inverse <MenubarShortcut>Ctrl+Shift+I</MenubarShortcut></MenubarItem>
                  <MenubarSeparator/>
                  <MenubarItem onClick={() => runAiSmartSelection('Select the main subject and make the background transparent.', null)}>Select Subject</MenubarItem>
                  <MenubarItem disabled>Color Range</MenubarItem>
                </MenubarContent>
              </MenubarMenu>
              <MenubarMenu>
                <MenubarTrigger><Blend className="mr-2"/>Filter</MenubarTrigger>
                <MenubarContent>
                    <MenubarSub>
                        <MenubarSubTrigger>Blur</MenubarSubTrigger>
                        <MenubarSubContent>
                            <MenubarItem>Gaussian Blur</MenubarItem>
                            <MenubarItem>Motion Blur</MenubarItem>
                            <MenubarItem>Radial Blur</MenubarItem>
                        </MenubarSubContent>
                    </MenubarSub>
                    <MenubarSub>
                        <MenubarSubTrigger>Sharpen</MenubarSubTrigger>
                        <MenubarSubContent>
                            <MenubarItem>Sharpen</MenubarItem>
                            <MenubarItem>Smart Sharpen</MenubarItem>
                        </MenubarSubContent>
                    </MenubarSub>
                     <MenubarSub>
                        <MenubarSubTrigger>Stylize</MenubarSubTrigger>
                        <MenubarSubContent>
                            <MenubarItem>Find Edges</MenubarItem>
                            <MenubarItem>Oil Paint</MenubarItem>
                        </MenubarSubContent>
                    </MenubarSub>
                </MenubarContent>
              </MenubarMenu>
               <MenubarMenu>
                <MenubarTrigger><View className="mr-2"/>View</MenubarTrigger>
                 <MenubarContent>
                  <MenubarCheckboxItem>Rulers</MenubarCheckboxItem>
                  <MenubarCheckboxItem>Grid</MenubarCheckboxItem>
                  <MenubarSeparator/>
                  <MenubarItem onClick={() => handleZoom('in')}>Zoom In</MenubarItem>
                  <MenubarItem onClick={() => handleZoom('out')}>Zoom Out</MenubarItem>
                </MenubarContent>
              </MenubarMenu>
                <MenubarMenu>
                <MenubarTrigger><AppWindow className="mr-2"/>Window</MenubarTrigger>
                 <MenubarContent>
                  <MenubarCheckboxItem checked>Toolbar</MenubarCheckboxItem>
                  <MenubarCheckboxItem checked>Layers</MenubarCheckboxItem>
                  <MenubarCheckboxItem>History</MenubarCheckboxItem>
                  <MenubarCheckboxItem>Navigator</MenubarCheckboxItem>
                </MenubarContent>
              </MenubarMenu>
            </Menubar>
        </div>

        <div className="flex-grow flex overflow-hidden pt-10 relative">
          <div className="w-16 bg-card/50 flex flex-col items-center p-2 border-r border-border space-y-1">
            {selectionTools.map((tool) => ( <Button key={tool.name} variant={activeTool === tool.name ? 'secondary' : 'ghost'} size="icon" onClick={() => setActiveTool(tool.name)} title={`${tool.name} (${tool.shortcut})`}> <tool.icon className="w-5 h-5" /> </Button> ))}
            <Separator className="my-2"/>
            {paintingTools.map((tool) => ( <Button key={tool.name} variant={activeTool === tool.name ? 'secondary' : 'ghost'} size="icon" onClick={() => setActiveTool(tool.name)} title={`${tool.name} (${tool.shortcut})`}> <tool.icon className="w-5 h-5" /> </Button>))}
             <Separator className="my-2"/>
             {textAndShapeTools.map((tool) => ( <Button key={tool.name} variant={activeTool === tool.name ? 'secondary' : 'ghost'} size="icon" onClick={() => setActiveTool(tool.name)} title={`${tool.name} (${tool.shortcut})`}> <tool.icon className="w-5 h-5" /> </Button> ))}
             <Separator className="my-2"/>
             {creativeTools.map((tool) => ( <Button key={tool.name} variant={activeTool === tool.name ? 'secondary' : 'ghost'} size="icon" onClick={() => setActiveTool(tool.name)} title={`${tool.name} (${tool.shortcut})`}> <tool.icon className="w-5 h-5" /> </Button>))}
            <Separator className="my-2"/>
             {navigationTools.map((tool) => ( <Button key={tool.name} variant={activeTool === tool.name ? 'secondary' : 'ghost'} size="icon" onClick={() => { setActiveTool(tool.name); if(tool.name === 'Zoom In') handleZoom('in'); if(tool.name === 'Zoom Out') handleZoom('out');}} title={`${tool.name} (${tool.shortcut})`}> <tool.icon className="w-5 h-5" /> </Button>))}
             <Separator className="my-2"/>
             <Button variant="ghost" size="icon" onClick={handleUndo} disabled={historyIndex <= 0} title="Undo (Ctrl+Z)"> <Undo2 className="w-5 h-5"/> </Button>
             <Button variant="ghost" size="icon" onClick={handleRedo} disabled={historyIndex >= history.length - 1} title="Redo (Ctrl+Y)"> <Redo2 className="w-5 h-5"/> </Button>
             <Separator className="my-2"/>
             <div className="w-10 h-10 rounded-md border-2 cursor-pointer" style={{ backgroundColor: brushColor, borderColor: brushColor === '#1A1A1A' ? 'hsl(var(--border))' : 'transparent' }} onClick={() => colorInputRef.current?.click()} title="Set Brush Color" />
          </div>

          <main ref={mainCanvasContainerRef} className="flex-grow flex items-center justify-center bg-background/80 overflow-auto p-4" onMouseUp={handleMouseUp} onMouseMove={handleMouseMove} onMouseLeave={handleMouseUp}>
             <div ref={canvasRef} className={cn("relative bg-muted/20 shadow-lg bg-white origin-top-left", ['Brush', 'Pencil', 'Eraser', 'Paint Bucket', 'Color Picker', 'Pen Tool'].includes(activeTool) ? 'cursor-crosshair' : (activeTool === 'Text' ? 'cursor-text' : (activeTool === 'Move' ? 'cursor-move' : (activeTool === 'Hand Tool' ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'))))} onClick={handleCanvasClick} onMouseDown={handleMouseDown} style={canvasStyle}>
                
                {layers.filter(l => l.visible).map(layer => {
                    const style: React.CSSProperties = {
                        position: 'absolute',
                        left: layer.x,
                        top: layer.y,
                        width: '100%',
                        height: '100%',
                        opacity: layer.opacity / 100,
                        pointerEvents: 'none',
                    };

                    if(layer.type === 'image') {
                        const src = layer.name === 'Background' ? imageUrl : layer.canvasDataUrl;
                        if (!src) return null;
                        return <Image key={layer.id} src={src} alt={layer.name} fill style={{...style, objectFit: 'contain'}} />;
                    }
                    if(layer.type === 'drawing' && layer.canvasDataUrl) {
                        return <Image key={layer.id} src={layer.canvasDataUrl} alt={layer.name} fill style={style} />;
                    }
                    return null;
                })}

                <canvas 
                    ref={drawingCanvasRef}
                    className="absolute top-0 left-0 w-full h-full pointer-events-none"
                    width={canvasDimensions.width}
                    height={canvasDimensions.height}
                />

                {renderCanvasOverlays()}

                 {textElements.map((el) => {
                  const layer = layers.find(l => l.id === el.layerId);
                  if (!layer || !layer.visible) return null;
                  
                  const textStyle: React.CSSProperties = {
                    position: 'absolute',
                    left: `${layer.x + el.x}px`,
                    top: `${layer.y + el.y}px`,
                    fontFamily: el.fontFamily,
                    color: el.color,
                    fontSize: `${el.fontSize}px`,
                    whiteSpace: 'pre-wrap',
                    zIndex: 10,
                    opacity: layer.opacity / 100,
                    cursor: activeTool === 'Move' ? 'move' : 'default'
                  };

                  return el.isEditing ? (
                      <textarea key={el.id} value={el.content} onChange={(e) => handleTextChange(el.id, e.target.value)} onBlur={() => handleTextBlur(el.id)} autoFocus style={{...textStyle, background: 'transparent', border: '1px dashed #ccc', outline: 'none', resize: 'none', width: 'auto', height: 'auto', minWidth: '100px', lineHeight: 1.2 }} />
                  ) : (
                      <div key={el.id} style={textStyle} onDoubleClick={() => { _setTextElements(prev => prev.map(textEl => textEl.id === el.id ? { ...textEl, isEditing: true } : textEl)) }}>
                          {el.content}
                      </div>
                  )
                 })}
                 {loading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/70 z-20">
                    <LoadingSpinner size={50} />
                    {loadingMessage && <p className="mt-4 text-sm text-foreground">{loadingMessage}</p>}
                  </div>
                )}
            </div>
          </main>

          <aside className="w-80 bg-card/50 border-l border-border flex flex-col">
            {renderRightPanel()}
          </aside>
        </div>
      </div>
    </div>
  );
}

export default function ImageEditorPage() {
  return (
    <AuthGuard>
      <ImageEditorContent />
    </AuthGuard>
  );
}
