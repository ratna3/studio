// src/app/about/page.tsx
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight, Heart } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';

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
              <Avatar className="w-32 h-32 border-4 border-primary">
                <AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
                <AvatarFallback className="text-4xl bg-secondary">RK</AvatarFallback>
              </Avatar>
            </div>
            <CardTitle className="text-3xl text-primary neon-glow-primary">
              Ratna Kirti
            </CardTitle>
            <CardDescription className="text-muted-foreground">Certified Full Stack Developer</CardDescription>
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
            <div className="mb-8">
              <Link href="https://ratna3.github.io/react-portfolio/" target="_blank" rel="noopener noreferrer">
                <Button>
                  View My Portfolio <ArrowRight className="ml-2" />
                </Button>
              </Link>
            </div>

            <Separator className="my-8 bg-border/50" />

            <div className="space-y-4">
               <h3 className="text-xl font-semibold text-accent">Support My Journey</h3>
               <p className="text-muted-foreground text-balance">
                 I am currently pursuing my education and any support to help cover my college tuition fees would be immensely appreciated. Your contribution will help me continue to learn, build, and create innovative projects like this one.
               </p>
               <Link href="https://gofund.me/f527b52b" target="_blank" rel="noopener noreferrer">
                <Button variant="destructive">
                  <Heart className="mr-2" /> Support My Education
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
