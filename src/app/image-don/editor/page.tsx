
// src/app/image-don/editor/page.tsx
'use client'

import { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from "@/components/ui/menubar";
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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Image from 'next/image';

const tools = [
  { icon: Move, name: 'Move', shortcut: 'V' },
  { icon: Crop, name: 'Crop', shortcut: 'C' },
  { icon: Pen, name: 'Brush', shortcut: 'B' },
  { icon: Eraser, name: 'Eraser', shortcut: 'E' },
  { icon: Pipette, name: 'Color Picker', shortcut: 'I' },
  { icon: Type, name: 'Text', shortcut: 'T' },
  { icon: ZoomIn, name: 'Zoom In', shortcut: '+' },
  { icon: ZoomOut, name: 'Zoom Out', shortcut: '-' },
];

const initialLayers = [
    { id: 1, name: 'Background', visible: true, locked: true },
    { id: 2, name: 'Adjustment Layer 1', visible: true, locked: false },
    { id: 3, name: 'Text Layer', visible: false, locked: false },
    { id: 4, name: 'Main Subject', visible: true, locked: false },
];

export default function ImageEditorPage() {
    const [activeTool, setActiveTool] = useState('Move');
    const [layers, setLayers] = useState(initialLayers);
    const [activeLayer, setActiveLayer] = useState(4);
    
    const toggleLayerVisibility = (id: number) => {
        setLayers(layers.map(layer => 
            layer.id === id ? { ...layer, visible: !layer.visible } : layer
        ));
    };

  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      <Header />
      <div className="flex-grow flex flex-col pt-20">
        {/* Menu Bar */}
        <div className="bg-card/80 border-b border-border px-4">
           <Menubar className="border-none bg-transparent p-0">
              <MenubarMenu>
                <MenubarTrigger>File</MenubarTrigger>
                <MenubarContent>
                  <MenubarItem>New <MenubarShortcut>Ctrl+N</MenubarShortcut></MenubarItem>
                  <MenubarItem>Open <MenubarShortcut>Ctrl+O</MenubarShortcut></MenubarItem>
                  <MenubarSeparator />
                  <MenubarItem>Save <MenubarShortcut>Ctrl+S</MenubarShortcut></MenubarItem>
                  <MenubarItem>Save As... <MenubarShortcut>Ctrl+Shift+S</MenubarShortcut></MenubarItem>
                  <MenubarSeparator />
                  <MenubarItem>Export As...</MenubarItem>
                </MenubarContent>
              </MenubarMenu>
              <MenubarMenu>
                <MenubarTrigger>Edit</MenubarTrigger>
                 <MenubarContent>
                  <MenubarItem>Undo <MenubarShortcut>Ctrl+Z</MenubarShortcut></MenubarItem>
                  <MenubarItem>Redo <MenubarShortcut>Ctrl+Y</MenubarShortcut></MenubarItem>
                  <MenubarSeparator />
                  <MenubarItem>Cut</MenubarItem>
                   <MenubarItem>Copy</MenubarItem>
                   <MenubarItem>Paste</MenubarItem>
                </MenubarContent>
              </MenubarMenu>
               <MenubarMenu>
                <MenubarTrigger>Layer</MenubarTrigger>
                 <MenubarContent>
                  <MenubarItem>New Layer</MenubarItem>
                  <MenubarItem>Duplicate Layer</MenubarItem>
                  <MenubarSeparator />
                  <MenubarItem>Delete Layer</MenubarItem>
                </MenubarContent>
              </MenubarMenu>
               <MenubarMenu>
                <MenubarTrigger>Select</MenubarTrigger>
                 <MenubarContent>
                  <MenubarItem>Select All</MenubarItem>
                  <MenubarItem>Deselect</MenubarItem>
                </MenubarContent>
              </MenubarMenu>
               <MenubarMenu>
                <MenubarTrigger>View</MenubarTrigger>
                 <MenubarContent>
                  <MenubarItem>Zoom In</MenubarItem>
                  <MenubarItem>Zoom Out</MenubarItem>
                </MenubarContent>
              </MenubarMenu>
            </Menubar>
        </div>

        <div className="flex-grow flex overflow-hidden">
          {/* Toolbar */}
          <div className="w-16 bg-card/50 flex flex-col items-center p-2 border-r border-border space-y-2">
            {tools.map((tool) => (
              <Button
                key={tool.name}
                variant={activeTool === tool.name ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => setActiveTool(tool.name)}
                title={`${tool.name} (${tool.shortcut})`}
              >
                <tool.icon className="w-5 h-5" />
              </Button>
            ))}
          </div>

          {/* Main Content */}
          <main className="flex-grow flex items-center justify-center bg-background/80 overflow-auto p-4">
             <div className="relative w-[800px] h-[600px] bg-muted/20 shadow-lg">
                <Image
                  src="https://placehold.co/800x600.png"
                  alt="Editing Canvas"
                  layout="fill"
                  data-ai-hint="abstract art"
                  className="object-contain pointer-events-none"
                />
            </div>
          </main>

          {/* Right Panel */}
          <aside className="w-80 bg-card/50 border-l border-border flex flex-col">
            <Card className="flex-grow rounded-none border-0 shadow-none">
              <CardHeader className="p-4">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Layers /> Layers
                </CardTitle>
              </CardHeader>
              <Separator/>
              <CardContent className="p-0">
                <ScrollArea className="h-[calc(100vh-250px)]">
                  <div className="p-2 space-y-1">
                    {layers.slice().reverse().map(layer => (
                         <div key={layer.id} 
                              className={cn("flex items-center gap-2 p-2 rounded-md cursor-pointer", activeLayer === layer.id ? 'bg-primary/20' : 'hover:bg-muted/50')}
                              onClick={() => setActiveLayer(layer.id)}
                         >
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => {e.stopPropagation(); toggleLayerVisibility(layer.id);}}>
                                {layer.visible ? <Eye className="h-4 w-4"/> : <EyeOff className="h-4 w-4 text-muted-foreground"/>}
                            </Button>
                            <div className="w-12 h-8 bg-muted rounded-sm border border-border">
                                {/* Thumbnail placeholder */}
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
          </aside>
        </div>
      </div>
    </div>
  );
}
