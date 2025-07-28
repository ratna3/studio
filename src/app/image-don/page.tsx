// src/app/image-don/page.tsx
'use client';

import {useState} from 'react';
import {Header} from '@/components/layout/Header';
import {Footer} from '@/components/layout/Footer';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
import {Upload, Wand2, Loader2, Eraser} from 'lucide-react';
import Image from 'next/image';
import {useToast} from '@/hooks/use-toast';
import { imageGeneration } from '@/ai/flows/image-generation';

export default function ImageDonPage() {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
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

  const handleGenerate = async () => {
    if (!imageUrl) {
      toast({
        variant: 'destructive',
        title: 'No image selected',
        description: 'Please upload an image to edit.',
      });
      return;
    }
    setLoading(true);

    try {
      const result = await imageGeneration({
        prompt: 'Remove the background from this image, making it transparent.',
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
      console.error('Error generating image:', error);
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: 'Failed to edit the image with AI.',
      });
    } finally {
      setLoading(false);
    }
  };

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
                  className="border-2 border-dashed border-border rounded-lg p-12 text-center cursor-pointer hover:border-primary transition-colors"
                >
                  {imageUrl ? (
                    <div className="relative aspect-video">
                      <Image
                        src={imageUrl}
                        alt="Uploaded preview"
                        layout="fill"
                        objectFit="contain"
                        className="rounded-md"
                      />
                    </div>
                  ) : (
                    <>
                      <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
                      <p className="mt-4 text-muted-foreground">
                        Drag and drop an image or click to browse.
                      </p>
                    </>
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
                <Button onClick={handleGenerate} disabled={loading || !imageUrl} className="w-full">
                  {loading ? <Loader2 className="mr-2 animate-spin"/> : <Eraser className="mr-2"/>}
                  Remove Background
                </Button>
                <Button disabled={!imageUrl} className="w-full" variant="secondary">
                  <Wand2 className="mr-2"/>
                  AI Enhance (Coming Soon)
                </Button>
              </div>
            </div>
            <p className="text-xs text-center mt-8 text-muted-foreground">
              Full-featured, layer-based image editing powered by AI.
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
