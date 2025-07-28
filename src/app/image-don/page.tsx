import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload } from "lucide-react";

export default function ImageDonPage() {
  return (
    <div className="flex flex-col min-h-screen animated-gradient-bg">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-24">
        <div className="text-center mb-12">
          <h1 className="font-headline text-5xl md:text-7xl font-bold text-primary neon-glow-primary">Image Don</h1>
          <p className="mt-4 text-xl text-muted-foreground">Your AI-powered photo editing suite.</p>
        </div>
        <Card className="max-w-4xl mx-auto bg-card/50 card-border-glow">
          <CardHeader>
            <CardTitle>Upload an Image to Get Started</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="border-2 border-dashed border-border rounded-lg p-12 text-center">
              <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
              <p className="mt-4 text-muted-foreground">Drag and drop an image or click to browse.</p>
              <Button variant="outline" className="mt-4 border-accent text-accent hover:bg-accent hover:text-accent-foreground">
                Select Image
              </Button>
            </div>
            <p className="text-xs text-center mt-4 text-muted-foreground">Coming Soon: Full-featured, layer-based image editing powered by AI.</p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
