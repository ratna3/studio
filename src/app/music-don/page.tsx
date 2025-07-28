import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Music } from "lucide-react";

export default function MusicDonPage() {
  return (
    <div className="flex flex-col min-h-screen animated-gradient-bg">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-24">
        <div className="text-center mb-12">
          <h1 className="font-headline text-5xl md:text-7xl font-bold text-primary neon-glow-primary">Music Don</h1>
          <p className="mt-4 text-xl text-muted-foreground">Your personal AI recording studio.</p>
        </div>
        <Card className="max-w-4xl mx-auto bg-card/50 card-border-glow">
          <CardHeader>
            <CardTitle>AI Music Generation</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
             <Music className="mx-auto h-12 w-12 text-muted-foreground" />
             <p className="mt-4 text-muted-foreground">Describe the music you want to create.</p>
             <Button variant="outline" className="mt-4 border-accent text-accent hover:bg-accent hover:text-accent-foreground">
                Generate Music
              </Button>
            <p className="text-xs text-center mt-4 text-muted-foreground">Coming Soon: A full-featured digital audio workstation to produce, mix, and master your music.</p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
