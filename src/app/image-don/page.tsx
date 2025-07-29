
// src/app/image-don/page.tsx
'use client';

import {useState} from 'react';
import Link from 'next/link';
import {Header} from '@/components/layout/Header';
import {Footer} from '@/components/layout/Footer';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
import {Upload, Wand2, Eraser, MoveRight} from 'lucide-react';
import Image from 'next/image';
import {useToast} from '@/hooks/use-toast';
import { imageGeneration } from '@/ai/flows/image-generation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SnakeLoader } from '@/components/common/SnakeLoader';
import { AuthGuard } from '@/components/layout/AuthGuard';


function ImageDonContent() {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const { toast } = useToast();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImageUrl(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveBackground = async () => {
    if (!imageUrl) {
      toast({
        variant: 'destructive',
        title: 'No image selected',
        description: 'Please upload an image to edit.',
      });
      return;
    }
    setLoading(true);
    setLoadingAction('background');

    try {
      const result = await imageGeneration({
        prompt: 'Remove the background from this image, making it transparent. Preserve the original subject.',
        photoDataUri: imageUrl
      });
      if(result.media) {
        setImageUrl(result.media);
        toast({
          title: 'Background Removed!',
          description: 'The AI has removed the background from your image.',
        });
      }
    } catch (error) {
      console.error('Error removing background:', error);
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: 'Failed to remove the background.',
      });
    } finally {
      setLoading(false);
      setLoadingAction(null);
    }
  };
  
  const handleEnhance = async (preset: 'little' | 'medium' | 'strong') => {
    if (!imageUrl) {
      toast({
        variant: 'destructive',
        title: 'No image selected',
        description: 'Please upload an image to enhance.',
      });
      return;
    }
    setLoading(true);
    setLoadingAction(preset);

    const prompts = {
      little: "Perform a light and subtle enhancement on this image. Adjust brightness and contrast slightly, and apply a gentle sharpening.",
      medium: "Perform a medium enhancement on this image. Balance the colors, improve the dynamic range, and apply a moderate level of sharpening.",
      strong: "Perform a strong and dramatic enhancement on this image. Maximize color vibrancy, significantly boost contrast and sharpness, and apply HDR-like effects."
    }

    try {
      const result = await imageGeneration({
        prompt: prompts[preset],
        photoDataUri: imageUrl
      });
      if(result.media) {
        setImageUrl(result.media);
        toast({
          title: 'Image Enhanced!',
          description: `Applied ${preset} correction.`,
        });
      }
    } catch (error) {
      console.error('Error enhancing image:', error);
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: 'Failed to enhance the image.',
      });
    } finally {
      setLoading(false);
      setLoadingAction(null);
    }
  }

  return (
    <div className="flex flex-col min-h-screen animated-gradient-bg">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-24">
        <div className="text-center mb-12">
          <h1 className="font-headline text-5xl md:text-7xl font-bold text-primary neon-glow-primary">
            Image Don
          </h1>
          <p className="mt-4 text-xl text-muted-foreground">
            Your AI-powered photo editing suite.
          </p>
        </div>
        <Card className="max-w-4xl mx-auto bg-card/50 card-border-glow">
          <CardHeader>
            <CardTitle>AI Image Editor</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div>
                <input
                  type="file"
                  id="imageUpload"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label
                  htmlFor="imageUpload"
                  className="border-2 border-dashed border-border rounded-lg p-12 text-center cursor-pointer hover:border-primary transition-colors flex items-center justify-center min-h-[250px]"
                >
                  {imageUrl ? (
                    <div className="relative aspect-video w-full">
                      <Image
                        src={imageUrl}
                        alt="Uploaded preview"
                        layout="fill"
                        objectFit="contain"
                        className="rounded-md"
                      />
                    </div>
                  ) : (
                    <div className="text-center">
                      <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
                      <p className="mt-4 text-muted-foreground">
                        Drag and drop an image or click to browse.
                      </p>
                    </div>
                  )}
                </label>
                 <Button
                    variant="outline"
                    className="w-full mt-4 border-accent text-accent hover:bg-accent hover:text-accent-foreground"
                    onClick={() => document.getElementById('imageUpload')?.click()}
                  >
                    {imageUrl ? 'Change Image' : 'Select Image'}
                  </Button>
              </div>
              <div className="space-y-4">
                <Button onClick={handleRemoveBackground} disabled={loading || !imageUrl} className="w-full">
                  {loading && loadingAction === 'background' ? <SnakeLoader className="mr-2"/> : <Eraser className="mr-2"/>}
                  Remove Background
                </Button>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button disabled={loading || !imageUrl} className="w-full" variant="secondary">
                       {(loading && (loadingAction === 'little' || loadingAction === 'medium' || loadingAction === 'strong')) ? <SnakeLoader className="mr-2"/> : <Wand2 className="mr-2"/>}
                       AI Enhance
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56">
                      <DropdownMenuItem onClick={() => handleEnhance('little')}>
                        Subtle Correction
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleEnhance('medium')}>
                        Medium Correction
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleEnhance('strong')}>
                        Strong Correction
                      </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Link href="/image-don/editor" className="w-full">
                  <Button disabled={!imageUrl} className="w-full" variant="outline">
                    Take it to DON.ai Editor
                    <MoveRight className="ml-2"/>
                  </Button>
                </Link>
              </div>
            </div>
            <p className="text-xs text-center mt-8 text-muted-foreground">
              Quickly edit with AI or take it to our full-featured, layer-based image editor.
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}

export default function ImageDonPage() {
  return (
    <AuthGuard>
      <ImageDonContent />
    </AuthGuard>
  );
}
