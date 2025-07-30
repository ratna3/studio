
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
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { AuthGuard } from '@/components/layout/AuthGuard';
import { useAuth } from '@/hooks/useAuth';

const GUEST_AI_LIMIT = 5;
const GUEST_USAGE_KEY = 'guestImageDonUsage';


function ImageDonContent() {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const { toast } = useToast();
  const { uid } = useAuth();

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

  const handleAiAction = async (prompt: string, actionName: string) => {
    if (!imageUrl) {
      toast({ variant: 'destructive', title: 'No image selected', description: 'Please upload an image to edit.' });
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
    setLoadingAction(actionName);

    try {
      const result = await imageGeneration({
        prompt: prompt,
        photoDataUri: imageUrl,
        userId: uid ?? undefined,
      });
      if(result.media) {
        setImageUrl(result.media);
        toast({
          title: 'Action Complete!',
          description: `The AI has processed your image.`,
        });
      }
    } catch (error: any) {
      console.error(`Error during ${actionName}:`, error);
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: error.message || `Failed to perform ${actionName}.`,
      });
    } finally {
      setLoading(false);
      setLoadingAction(null);
    }
  }

  const handleRemoveBackground = () => {
    handleAiAction('Remove the background from this image, making it transparent. Preserve the original subject.', 'background');
  };
  
  const handleEnhance = (preset: 'little' | 'medium' | 'strong') => {
    const prompts = {
      little: "Perform a light and subtle enhancement on this image. Adjust brightness and contrast slightly, and apply a gentle sharpening.",
      medium: "Perform a medium enhancement on this image. Balance the colors, improve the dynamic range, and apply a moderate level of sharpening.",
      strong: "Perform a strong and dramatic enhancement on this image. Maximize color vibrancy, significantly boost contrast and sharpness, and apply HDR-like effects."
    }
    handleAiAction(prompts[preset], preset);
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
                  {loading && loadingAction === 'background' ? <LoadingSpinner className="mr-2"/> : <Eraser className="mr-2"/>}
                  Remove Background
                </Button>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button disabled={loading || !imageUrl} className="w-full" variant="secondary">
                       {(loading && (loadingAction === 'little' || loadingAction === 'medium' || loadingAction === 'strong')) ? <LoadingSpinner className="mr-2"/> : <Wand2 className="mr-2"/>}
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
              Quickly edit with AI or take it to our full-featured, layer-based image editor. (5 free AI actions per day)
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
