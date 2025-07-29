

// src/app/image-don/editor/page.tsx
'use client'

import { useState, useEffect, useRef, MouseEvent as ReactMouseEvent, useCallback } from 'react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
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
  Spline,
  AppWindow,
  File,
  Edit,
  Image as ImageIcon,
  BoxSelect,
  View,
  CheckSquare,
  PenTool,
  GitBranch,
  Squirrel,
  Search,
  Palette,
  X,
  Undo2,
  Redo2,
  Scaling,
  Check,
  XCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { motion } from 'framer-motion';
import { imageGeneration } from '@/ai/flows/image-generation';
import { findFont } from '@/ai/flows/font-finder';
import { smartSelection } from '@/ai/flows/smart-selection';
import { useToast } from '@/hooks/use-toast';
import { SnakeLoader } from '@/components/common/SnakeLoader';
import { resizeImage } from '@/ai/flows/resize-image';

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
    { icon: Spline, name: 'Smudge Tool', shortcut: '' },
];

const textAndShapeTools = [
    { icon: Type, name: 'Text', shortcut: 'T' },
    { icon: PenTool, name: 'Pen Tool', shortcut: 'P' },
    { icon: CheckSquare, name: 'Rectangle Tool', shortcut: 'U' },
]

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
  type: 'image' | 'adjustment' | 'text';
}

const initialLayers: Layer[] = [
    { id: 1, name: 'Background', visible: true, locked: true, opacity: 100, blendMode: 'Normal', type: 'image' },
    { id: 2, name: 'Adjustment Layer 1', visible: true, locked: false, opacity: 75, blendMode: 'Overlay', type: 'adjustment' },
    { id: 3, name: 'Text Layer', visible: true, locked: false, opacity: 100, blendMode: 'Normal', type: 'text' },
    { id: 4, name: 'Main Subject', visible: true, locked: false, opacity: 100, blendMode: 'Normal', type: 'image' },
];

const blendModes = [
    'Normal', 'Multiply', 'Screen', 'Overlay', 'Darken', 'Lighten', 'ColorDodge', 'ColorBurn', 'HardLight', 'SoftLight'
];

const initialFonts = [
  "Arial", "Verdana", "Georgia", "Times New Roman", "Courier New",
  "Lobster", "Pacifico", "Caveat", "Bangers", "Press Start 2P",
  "Sacramento", "Special Elite", "Abril Fatface", "Kaushan Script", "Black Ops One",
  "Roboto", "Open Sans", "Lato", "Montserrat", "Oswald", "Raleway",
  "Poppins", "Noto Sans", "Merriweather", "Playfair Display", "Inter", "Space Grotesk"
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
  drawingCanvasDataUrl: string | null;
}

type Point = { x: number; y: number };
type ActivePanel = 'layers' | 'text' | 'brightness-contrast' | 'hue-saturation' | 'resize' | 'brush';

const socialMediaPresets = {
  'original': { width: 0, height: 0, name: 'Original Image Size' }, // Placeholder, will be replaced
  'instagram-post': { width: 1080, height: 1080, name: 'Instagram Post (1:1)' },
  'instagram-story': { width: 1080, height: 1920, name: 'Instagram Story (9:16)' },
  'facebook-post': { width: 1200, height: 630, name: 'Facebook Post' },
  'twitter-post': { width: 1024, height: 512, name: 'Twitter Post' },
};


export default function ImageEditorPage() {
    const [activeTool, setActiveTool] = useState('Move');
    const [activePanel, setActivePanel] = useState<ActivePanel>('layers');
    const [activeLayer, setActiveLayer] = useState(4);
    const [isSelecting, setIsSelecting] = useState(false);
    const [selectionRect, setSelectionRect] = useState<Point & { width: number; height: number } | null>(null);
    const [startPoint, setStartPoint] = useState<Point | null>(null);
    const [polygonPoints, setPolygonPoints] = useState<Point[]>([]);
    const [currentMousePos, setCurrentMousePos] = useState<Point | null>(null);
    const [loading, setLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState<string | null>(null);
    const { toast } = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const canvasRef = useRef<HTMLDivElement>(null);
    const [fontSearchQuery, setFontSearchQuery] = useState("");
    const [availableFonts, setAvailableFonts] = useState(initialFonts);
    const [selectedFont, setSelectedFont] = useState("Arial");
    const [foregroundColor, setForegroundColor] = useState('#00FFFF'); // Neon Cyan
    const colorInputRef = useRef<HTMLInputElement>(null);
    const [_canvasDimensions, _setCanvasDimensions] = useState({ width: 800, height: 600 });
    const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });
    const [zoom, setZoom] = useState(1);
    const [selectedPreset, setSelectedPreset] = useState<string>('original');
    const drawingCanvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [brushColor, setBrushColor] = useState('#00FFFF');
    const [brushSize, setBrushSize] = useState(5);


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

    const pushToHistory = useCallback((newState: EditorState) => {
      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push(newState);
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    }, [history, historyIndex]);

    const recordHistory = useCallback(() => {
        const currentState = {
            imageUrl,
            textElements,
            layers,
            adjustments,
            canvasDimensions,
            drawingCanvasDataUrl: drawingCanvasRef.current?.toDataURL() ?? null,
        };
        pushToHistory(currentState);
    }, [pushToHistory, imageUrl, textElements, layers, adjustments, canvasDimensions]);
    
    const restoreState = useCallback((state: EditorState) => {
        _setImageUrl(state.imageUrl);
        _setTextElements(state.textElements);
        _setLayers(state.layers);
        _setAdjustments(state.adjustments);
        _setCanvasDimensions(state.canvasDimensions);
        if (drawingCanvasRef.current) {
            const ctx = drawingCanvasRef.current.getContext('2d');
            ctx?.clearRect(0, 0, drawingCanvasRef.current.width, drawingCanvasRef.current.height);
            if (state.drawingCanvasDataUrl) {
                const img = document.createElement('img');
                img.src = state.drawingCanvasDataUrl;
                img.onload = () => {
                    ctx?.drawImage(img, 0, 0);
                }
            }
        }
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
      recordHistory();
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
        if (['Brush', 'Pencil', 'Eraser'].includes(activeTool)) {
            setActivePanel('brush');
        } else if (['Text', 'Rectangle Tool'].includes(activeTool)) {
            setActivePanel('text');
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
    
    useEffect(() => {
        // Ensure drawing canvas matches main canvas dimensions
        if (drawingCanvasRef.current) {
            const currentData = drawingCanvasRef.current.toDataURL();
            drawingCanvasRef.current.width = canvasDimensions.width;
            drawingCanvasRef.current.height = canvasDimensions.height;
            const ctx = drawingCanvasRef.current.getContext('2d');
            const img = new window.Image();
            img.src = currentData;
            img.onload = () => {
                ctx?.drawImage(img, 0, 0);
            }
        }
    }, [canvasDimensions]);

    const toggleLayerVisibility = (id: number) => {
      const newLayers = layers.map(layer => 
          layer.id === id ? { ...layer, visible: !layer.visible } : layer
      );
      _setLayers(newLayers);
      const currentState = { imageUrl, textElements, layers: newLayers, adjustments, canvasDimensions, drawingCanvasDataUrl: drawingCanvasRef.current?.toDataURL() ?? null };
      pushToHistory(currentState);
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
            // Clear drawing canvas on new image
            if (drawingCanvasRef.current) {
                const ctx = drawingCanvasRef.current.getContext('2d');
                ctx?.clearRect(0, 0, newImageDimensions.width, newImageDimensions.height);
            }
            const currentState = { imageUrl: newImageUrl, textElements: [], layers, adjustments: defaultAdjustments, canvasDimensions: newImageDimensions, drawingCanvasDataUrl: null };
            pushToHistory(currentState);
          };
        };
        reader.readAsDataURL(file);
      }
    };

    const handleExport = () => {
      if (!imageUrl && !drawingCanvasRef.current?.toDataURL()) return;

      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = canvasDimensions.width;
      exportCanvas.height = canvasDimensions.height;
      const ctx = exportCanvas.getContext('2d');

      if (!ctx) return;
      
      const img = new window.Image();
      if(imageUrl){
          img.src = imageUrl;
          img.onload = () => {
              ctx.drawImage(img, 0, 0, canvasDimensions.width, canvasDimensions.height);
              if (drawingCanvasRef.current) {
                  ctx.drawImage(drawingCanvasRef.current, 0, 0);
              }
              const link = document.createElement('a');
              link.href = exportCanvas.toDataURL('image/png');
              link.download = 'edited-image.png';
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
          };
      } else if (drawingCanvasRef.current) {
          ctx.drawImage(drawingCanvasRef.current, 0, 0);
          const link = document.createElement('a');
          link.href = exportCanvas.toDataURL('image/png');
          link.download = 'edited-image.png';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
      }
    };

    const runAiImageAction = async (prompt: string, loadingMessage: string) => {
      if (!imageUrl) {
        toast({ variant: 'destructive', title: 'No Image', description: 'Please load an image first.' });
        return;
      }
      setLoading(true);
      setLoadingMessage(loadingMessage);
      try {
        const result = await imageGeneration({
          prompt,
          photoDataUri: imageUrl
        });

        if (result.media) {
          _setImageUrl(result.media);
          const currentState = { imageUrl: result.media, textElements, layers, adjustments, canvasDimensions, drawingCanvasDataUrl: drawingCanvasRef.current?.toDataURL() ?? null };
          pushToHistory(currentState);
          toast({
            title: 'Action Complete!',
            description: 'The AI has processed your request.',
          });
        }
      } catch (error) {
        console.error("Error during AI image action:", error);
        toast({
          variant: 'destructive',
          title: 'AI Action Failed',
          description: 'Could not process the image action.',
        });
      } finally {
        setLoading(false);
        setLoadingMessage(null);
      }
    }
    
    const runAiSmartSelection = async (prompt: string) => {
      if (!imageUrl) {
        toast({ variant: 'destructive', title: 'No Image', description: 'Please load an image first.' });
        return;
      }
      setLoading(true);
      setLoadingMessage("AI is processing your selection...");
      try {
        const result = await smartSelection({
          prompt,
          photoDataUri: imageUrl
        });

        if (result.media) {
          _setImageUrl(result.media);
          const currentState = { imageUrl: result.media, textElements, layers, adjustments, canvasDimensions, drawingCanvasDataUrl: drawingCanvasRef.current?.toDataURL() ?? null };
          pushToHistory(currentState);
          toast({
            title: 'Action Complete!',
            description: 'The AI has processed your request.',
          });
        }
      } catch (error) {
        console.error("Error during AI smart selection:", error);
        toast({
          variant: 'destructive',
          title: 'AI Action Failed',
          description: 'Could not process the smart selection.',
        });
      } finally {
        setLoading(false);
        setLoadingMessage(null);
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

            const currentState = { imageUrl: croppedImageUrl, textElements, layers, adjustments, canvasDimensions: newCanvasDimensions, drawingCanvasDataUrl: drawingCanvasRef.current?.toDataURL() ?? null };
            pushToHistory(currentState);

            setSelectionRect(null);
            toast({ title: 'Image Cropped', description: 'The image has been successfully cropped.' });
        };
    };

    const handleCancelCrop = () => {
        setSelectionRect(null);
    };

    const handleCanvasClick = (e: ReactMouseEvent<HTMLDivElement>) => {
      if (activeTool !== 'Paint Bucket' || !imageUrl) return;
    
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      
      const x = Math.round((e.clientX - rect.left) / zoom);
      const y = Math.round((e.clientY - rect.top) / zoom);
      
      const prompt = `Using the paint bucket tool, fill the area at coordinates (${x}, ${y}) with the color ${brushColor}.`;
      runAiImageAction(prompt, "AI is filling the area...");
    };

    const handleMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
      if (!canvasRef.current) return;
      if (activeTool === 'Crop' && selectionRect) return; // Don't start new selection if crop is pending
      const rect = canvasRef.current.getBoundingClientRect();
      const x = (e.clientX - rect.left) / zoom;
      const y = (e.clientY - rect.top) / zoom;
      
      setStartPoint({ x, y });

      if (['Auto cut', 'Crop'].includes(activeTool)) {
          setIsSelecting(true);
          setSelectionRect({ x, y, width: 0, height: 0 });
      } else if (['Brush', 'Pencil', 'Eraser'].includes(activeTool)) {
          setIsDrawing(true);
          const ctx = drawingCanvasRef.current?.getContext('2d');
          if (ctx) {
            ctx.beginPath();
            ctx.moveTo(x, y);
          }
      } else if (activeTool === 'Text') {
          const textLayer = layers.find(l => l.id === activeLayer && l.type === 'text');
          if (!textLayer || !textLayer.visible) {
             toast({ variant: 'destructive', title: 'Text Layer Not Active', description: 'Please select a visible text layer to add text.' });
             return;
          }
          _setTextElements(prev => prev.map(el => ({ ...el, isEditing: false })));
          const newTextElement: TextElement = {
              id: Date.now(),
              content: 'Your Text Here',
              x: x,
              y: y,
              fontFamily: selectedFont,
              color: foregroundColor,
              fontSize: 24,
              isEditing: true,
              layerId: activeLayer
          };
          const newTextElements = [..._textElements, newTextElement];
          _setTextElements(newTextElements);
          const currentState = { imageUrl, textElements: newTextElements, layers, adjustments, canvasDimensions, drawingCanvasDataUrl: drawingCanvasRef.current?.toDataURL() ?? null };
          pushToHistory(currentState);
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
        } else if (isDrawing && ['Brush', 'Pencil', 'Eraser'].includes(activeTool)) {
            const ctx = drawingCanvasRef.current?.getContext('2d');
            if (ctx) {
                ctx.lineTo(currentX, currentY);
                if (activeTool === 'Eraser') {
                  ctx.globalCompositeOperation = 'destination-out';
                  ctx.strokeStyle = "rgba(0,0,0,1)"; // Color doesn't matter for eraser, but needs to be opaque
                } else {
                  ctx.globalCompositeOperation = 'source-over';
                  ctx.strokeStyle = brushColor;
                }
                ctx.lineWidth = brushSize;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.stroke();
            }
        }
    };

    const handleMouseUp = () => {
        if (isSelecting && selectionRect) {
            setIsSelecting(false);
            setStartPoint(null);
            if (selectionRect.width > 5 || selectionRect.height > 5) {
                if (activeTool === 'Auto cut') {
                    const selectionPrompt = `The user selected a rectangular area from (${Math.round(selectionRect.x)}, ${Math.round(selectionRect.y)}) to (${Math.round(selectionRect.x + selectionRect.width)}, ${Math.round(selectionRect.y + selectionRect.height)}).`;
                    runAiSmartSelection(`${selectionPrompt} Select the main subject within this area and make the background transparent.`);
                    setSelectionRect(null);
                }
            }
            if (activeTool !== 'Crop') {
                setTimeout(() => setSelectionRect(null), 200);
            }
        } else if (isDrawing && ['Brush', 'Pencil', 'Eraser'].includes(activeTool)) {
            setIsDrawing(false);
            const ctx = drawingCanvasRef.current?.getContext('2d');
            if(ctx) {
               ctx.closePath();
            }
            recordHistory();
        }
    };
    
    const handleMouseUpWithHistory = () => {
        handleMouseUp();
        const movedText = false;
        if (movedText) {
            recordHistory();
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

  const handleTextChange = (id: number, newContent: string) => {
    _setTextElements(prev => prev.map(el => el.id === id ? { ...el, content: newContent } : el));
  };

  const handleTextBlur = (id: number) => {
    let textChanged = false;
    let finalElements: (TextElement | null)[] = [];
    _setTextElements(prev => {
        finalElements = prev.map(el => {
          if (el.id === id) {
            textChanged = true;
            return el.content.trim() === '' ? null : { ...el, isEditing: false };
          }
          return el;
        });
        return finalElements.filter((el): el is TextElement => el !== null);
    });
    
    if (textChanged) {
        const newTextElements = finalElements.filter((el): el is TextElement => el !== null);
        const currentState = { imageUrl, textElements: newTextElements, layers, adjustments, canvasDimensions, drawingCanvasDataUrl: drawingCanvasRef.current?.toDataURL() ?? null };
        pushToHistory(currentState);
    }
  };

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
            const currentState = { imageUrl, textElements, layers, adjustments, canvasDimensions: { width: preset.width, height: preset.height }, drawingCanvasDataUrl: drawingCanvasRef.current?.toDataURL() ?? null };
            pushToHistory(currentState);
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
            const currentState = { imageUrl: result.media, textElements, layers, adjustments, canvasDimensions: imageDimensions, drawingCanvasDataUrl: drawingCanvasRef.current?.toDataURL() ?? null };
            pushToHistory(currentState);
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
      setZoom(prev => Math.min(prev * 1.2, 5)); // max zoom 500%
    } else {
      setZoom(prev => Math.max(prev / 1.2, 0.1)); // min zoom 10%
    }
  };


  const renderRightPanel = () => {
    switch(activePanel) {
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
                   <Select value={selectedFont} onValueChange={setSelectedFont}>
                      <SelectTrigger><SelectValue placeholder="Select a font" style={{ fontFamily: selectedFont }}/></SelectTrigger>
                      <SelectContent>
                        {availableFonts.sort().map(font => ( <SelectItem key={font} value={font} style={{ fontFamily: font }}>{font}</SelectItem> ))}
                      </SelectContent>
                    </Select>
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
                    <div className="w-full h-10 rounded-md border border-input" style={{ backgroundColor: foregroundColor }} onClick={() => colorInputRef.current?.click()} />
                    <input ref={colorInputRef} type="color" value={foregroundColor} onChange={(e) => setForegroundColor(e.target.value)} className="absolute invisible" />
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
                      <Slider id="opacity" defaultValue={[layers.find(l => l.id === activeLayer)?.opacity ?? 100]} max={100} step={1} className="w-24" onValueChange={(value) => handleOpacityChange(activeLayer, value)} onValueCommit={() => recordHistory()} />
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
                              {imageUrl && (layer.type === 'image' || layer.name === 'Background') && ( <Image src={imageUrl} alt={layer.name} fill style={{objectFit: "cover"}} /> )}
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
                  <Button variant="ghost" size="icon" title="New Layer"><PlusSquare/></Button>
                  <Button variant="ghost" size="icon" title="Duplicate Layer"><Copy/></Button>
                  <Button variant="ghost" size="icon" title="Adjustments"><SlidersHorizontal/></Button>
                  <Button variant="ghost" size="icon" title="Delete Layer" className="hover:text-destructive"><Trash2/></Button>
              </div>
          </Card>
        );
    }
  }

  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
      <Header />
      <div className="flex-grow flex flex-col pt-16">
        <div className="absolute top-20 left-0 right-0 z-40 bg-card/80 border-b border-border px-4">
           <Menubar className="border-none bg-transparent p-0">
              <MenubarMenu>
                <MenubarTrigger><File className="mr-2"/>File</MenubarTrigger>
                <MenubarContent>
                  <MenubarItem disabled>New <MenubarShortcut>Ctrl+N</MenubarShortcut></MenubarItem>
                  <MenubarItem onClick={handleFileOpen}>Open <MenubarShortcut>Ctrl+O</MenubarShortcut></MenubarItem>
                  <MenubarSeparator />
                  <MenubarItem disabled>Save <MenubarShortcut>Ctrl+S</MenubarShortcut></MenubarItem>
                  <MenubarItem disabled>Save As... <MenubarShortcut>Ctrl+Shift+S</MenubarShortcut></MenubarItem>
                  <MenubarSeparator />
                  <MenubarSub>
                    <MenubarSubTrigger>Export</MenubarSubTrigger>
                    <MenubarSubContent>
                      <MenubarItem onClick={handleExport}>Export as PNG</MenubarItem>
                      <MenubarItem disabled>Export as JPG</MenubarItem>
                      <MenubarItem disabled>Export as SVG</MenubarItem>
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
                  <MenubarItem disabled>Cut</MenubarItem>
                   <MenubarItem disabled>Copy</MenubarItem>
                   <MenubarItem disabled>Paste</MenubarItem>
                   <MenubarSeparator/>
                   <MenubarItem disabled>Free Transform <MenubarShortcut>Ctrl+T</MenubarShortcut></MenubarItem>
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
                  <MenubarItem>New Layer</MenubarItem>
                  <MenubarItem>Duplicate Layer</MenubarItem>
                  <MenubarSeparator />
                  <MenubarItem>Delete Layer</MenubarItem>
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
                  <MenubarItem onClick={() => runAiSmartSelection('Select the main subject and make the background transparent.')}>Select Subject</MenubarItem>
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
             {navigationTools.map((tool) => ( <Button key={tool.name} variant={activeTool === tool.name ? 'secondary' : 'ghost'} size="icon" onClick={() => { setActiveTool(tool.name); if(tool.name === 'Zoom In') handleZoom('in'); if(tool.name === 'Zoom Out') handleZoom('out');}} title={`${tool.name} (${tool.shortcut})`}> <tool.icon className="w-5 h-5" /> </Button> ))}
             <Separator className="my-2"/>
             <Button variant="ghost" size="icon" onClick={handleUndo} disabled={historyIndex <= 0} title="Undo (Ctrl+Z)"> <Undo2 className="w-5 h-5"/> </Button>
             <Button variant="ghost" size="icon" onClick={handleRedo} disabled={historyIndex >= history.length - 1} title="Redo (Ctrl+Y)"> <Redo2 className="w-5 h-5"/> </Button>
             <Separator className="my-2"/>
             <div className="w-10 h-10 rounded-md border-2 cursor-pointer" style={{ backgroundColor: foregroundColor, borderColor: foregroundColor === '#1A1A1A' ? 'hsl(var(--border))' : 'transparent' }} onClick={() => colorInputRef.current?.click()} title="Set Foreground Color" />
          </div>

          <main className="flex-grow flex items-center justify-center bg-background/80 overflow-auto p-4">
             <div ref={canvasRef} className={cn("relative bg-muted/20 shadow-lg bg-white origin-center", ['Brush', 'Pencil', 'Eraser', 'Paint Bucket'].includes(activeTool) ? 'cursor-crosshair' : (activeTool === 'Text' ? 'cursor-text' : 'cursor-default'))} onClick={handleCanvasClick} onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUpWithHistory} onMouseLeave={handleMouseUp} style={{ width: `${canvasDimensions.width}px`, height: `${canvasDimensions.height}px`, transform: `scale(${zoom})` }}>
                {imageUrl && (
                  <Image
                    src={imageUrl}
                    alt="Editing Canvas"
                    fill
                    className="object-contain pointer-events-none"
                    style={{
                      filter: `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturation}%) hue-rotate(${adjustments.hue}deg)`,
                      // Note: CSS `filter` lightness is complex to map from a -100 to 100 range.
                      // A more complex solution with color matrix might be needed for perfect lightness.
                    }}
                  />
                )}
                {!imageUrl && <div className="w-full h-full bg-white"/>}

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
                  return el.isEditing ? (
                      <textarea key={el.id} value={el.content} onChange={(e) => handleTextChange(el.id, e.target.value)} onBlur={() => handleTextBlur(el.id)} autoFocus style={{ position: 'absolute', left: `${el.x}px`, top: `${el.y}px`, fontFamily: el.fontFamily, color: el.color, fontSize: `${el.fontSize}px`, background: 'transparent', border: '1px dashed #ccc', outline: 'none', resize: 'none', width: 'auto', height: 'auto', minWidth: '100px', lineHeight: 1.2, zIndex: 10, }} />
                  ) : (
                      <div key={el.id} style={{ position: 'absolute', left: `${el.x}px`, top: `${el.y}px`, fontFamily: el.fontFamily, color: el.color, fontSize: `${el.fontSize}px`, cursor: 'move', whiteSpace: 'pre-wrap', zIndex: 10, }} onDoubleClick={() => { _setTextElements(prev => prev.map(textEl => textEl.id === el.id ? { ...textEl, isEditing: true } : textEl)) }}>
                          {el.content}
                      </div>
                  )
                 })}
                 {loading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/70 z-20">
                    <SnakeLoader className="w-12 h-12" />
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
