// src/app/about/page.tsx
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';

const technologies = [
  'Next.js',
  'React',
  'TypeScript',
  'Tailwind CSS',
  'ShadCN UI',
  'Genkit',
  'Firebase',
];

export default function AboutPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow flex items-center justify-center px-4 py-24">
        <Card className="w-full max-w-2xl bg-card/50 card-border-glow">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
                 <Image
                    data-ai-hint="developer portrait"
                    src="https://storage.googleapis.com/studioprod/42409712-4214-4537-8835-360527c739f7.jpeg"
                    alt="Ratna Kirti"
                    width={128}
                    height={128}
                    className="rounded-full border-4 border-primary"
                  />
            </div>
            <CardTitle className="text-3xl text-primary neon-glow-primary">
              Ratna Kirti
            </CardTitle>
            <p className="text-muted-foreground">Certified Full Stack Developer</p>
          </CardHeader>
          <CardContent className="text-center">
            <p className="mb-6 text-lg text-balance">
              I am a passionate developer with expertise in building modern, responsive, and AI-powered web applications. This project showcases my ability to integrate cutting-edge technologies to create a seamless user experience.
            </p>
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-accent mb-4">Technology Stack</h3>
              <div className="flex flex-wrap justify-center gap-2">
                {technologies.map(tech => (
                  <Badge key={tech} variant="secondary">{tech}</Badge>
                ))}
              </div>
            </div>
            <Link href="https://ratna3.github.io/react-portfolio/" target="_blank" rel="noopener noreferrer">
              <Button>
                View My Portfolio <ArrowRight className="ml-2" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
