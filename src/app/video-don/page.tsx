import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clapperboard } from "lucide-react";

export default function VideoDonPage() {
  return (
    <div className="flex flex-col min-h-screen animated-gradient-bg">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-24">
        <div className="text-center mb-12">
          <h1 className="font-headline text-5xl md:text-7xl font-bold text-primary neon-glow-primary">Video Don</h1>
          <p className="mt-4 text-xl text-muted-foreground">Craft compelling stories with AI precision.</p>
        </div>
        <Card className="max-w-4xl mx-auto bg-card/50 card-border-glow">
          <CardHeader>
            <CardTitle>AI Video Generation</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <Clapperboard className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">Describe the video you want to create.</p>
            <Button variant="outline" className="mt-4 border-accent text-accent hover:bg-accent hover:text-accent-foreground">
                Generate Video
            </Button>
            <p className="text-xs text-center mt-4 text-muted-foreground">Coming Soon: A powerful, timeline-based interface for multi-track video editing.</p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
