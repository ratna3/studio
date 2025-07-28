import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/sections/HeroSection";
import { FeatureSection, type Feature } from "@/components/sections/FeatureSection";
import { Palette, Code, Image as ImageIcon, Mic, Video } from "lucide-react";

const features: Feature[] = [
  {
    icon: <Palette size={32} className="text-primary" />,
    title: "Canvas Editor",
    description: "Unleash your creativity with an interactive canvas. Manipulate objects, utilize powerful drawing tools, manage layers, and export your masterpieces. Built on the flexible and powerful Fabric.js.",
    imageUrl: "https://placehold.co/800x600.png",
    imageHint: "digital art canvas"
  },
  {
    icon: <ImageIcon size={32} className="text-primary" />,
    title: "Image Editor",
    description: "Transform your images with professional-grade tools. Apply filters, adjust colors, crop, resize, and add text overlays or annotations. Powered by the versatile Filerobot Image Editor.",
    imageUrl: "https://placehold.co/800x600.png",
    imageHint: "photo editing interface"
  },
  {
    icon: <Video size={32} className="text-primary" />,
    title: "Video Editor",
    description: "Craft stunning videos with a timeline-based editor. Compose complex scenes, add text animations, seamless transitions, and manage audio tracks. Leveraging the cinematic power of Remotion.",
    imageUrl: "https://placehold.co/800x600.png",
    imageHint: "video editing timeline"
  },
  {
    icon: <Mic size={32} className="text-primary" />,
    title: "Audio Editor",
    description: "Sculpt your sound with precision. Visualize waveforms, trim and cut clips, apply effects, and export in multiple formats. Built with the robust WaveSurfer.js for ultimate audio control.",
    imageUrl: "https://placehold.co/800x600.png",
    imageHint: "audio waveform editor"
  },
  {
    icon: <Code size={32} className="text-primary" />,
    title: "AI-Powered IDE",
    description: "Supercharge your coding workflow. Our integrated development environment, based on Monaco Editor, offers syntax highlighting, IntelliSense, and a built-in terminal, all enhanced by a powerful AI assistant for code completion, explanation, and bug detection.",
    imageUrl: "https://placehold.co/800x600.png",
    imageHint: "code editor dark"
  },
];


export const LandingPage = () => {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow">
        <HeroSection />
        <div id="features" className="relative">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1px] h-full bg-gradient-to-b from-primary/50 via-primary/20 to-transparent"></div>
           {features.map((feature, index) => (
             <FeatureSection 
                key={feature.title} 
                feature={feature} 
                reverse={index % 2 !== 0} 
                isLast={index === features.length - 1}
                isIDE={feature.title.includes("IDE")}
              />
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
};
