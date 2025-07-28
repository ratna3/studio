
// src/app/image-don/editor/page.tsx
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';

export default function ImageEditorPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow flex items-center justify-center">
        <div className="text-center">
          <h1 className="font-headline text-4xl text-primary neon-glow-primary">
            Professional Image Editor
          </h1>
          <p className="mt-4 text-xl text-muted-foreground">
            Coming Soon: A powerful, GIMP-like image editor for all your creative needs.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
