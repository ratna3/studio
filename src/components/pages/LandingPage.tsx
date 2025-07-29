import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/sections/HeroSection";
import { FeatureSection, type Feature } from "@/components/sections/FeatureSection";
import { Code, Image as ImageIcon, Mic, Video } from "lucide-react";
import Link from "next/link";

const features: Feature[] = [
  {
    icon: <ImageIcon size={32} className="text-primary" />,
    title: "Image Don",
    description: "Experience professional-grade photo editing with a comprehensive suite of tools. From complex layer management to precise color correction and advanced filters, Image Don provides the power and flexibility to bring your creative vision to life.",
    imageUrl: "https://storage.googleapis.com/maker-studio-project-files-prod/ai-photo-editor/1.png",
    imageHint: "photo editing interface",
    link: "/image-don"
  },
  {
    icon: <Video size={32} className="text-primary" />,
    title: "Video Don",
    description: "Dive into multi-track video editing with a powerful, timeline-based interface. Handle hundreds of video and audio tracks, utilize advanced effects and transitions, and craft compelling stories with the precision of a professional suite.",
    imageUrl: "https://storage.googleapis.com/maker-studio-project-files-prod/ai-video-editor/1.png",
    imageHint: "video editing timeline",
    link: "/video-don"
  },
  {
    icon: <Mic size={32} className="text-primary" />,
    title: "Music Don",
    description: "Produce, mix, and master your music with a full-featured digital audio workstation. From composing melodies with a rich set of instruments to arranging complex tracks and exporting in high-quality formats, Music Don is your personal recording studio.",
    imageUrl: "https://storage.googleapis.com/maker-studio-project-files-prod/ai-music-editor/1.png",
    imageHint: "audio waveform editor",
    link: "/music-don"
  },
  {
    icon: <Code size={32} className="text-primary" />,
    title: "DON.AI <> Code",
    description: "Supercharge your coding workflow with a powerful AI assistant. Our integrated development environment offers intelligent code completion, in-depth explanations, and automated bug detection to help you write better code, faster.",
    imageUrl: "https://storage.googleapis.com/maker-studio-project-files-prod/ai-code-editor/1.png",
    imageHint: "code editor dark",
    link: "/code-don"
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
             <Link href={feature.link} key={feature.title}>
               <FeatureSection 
                  feature={feature} 
                  reverse={index % 2 !== 0} 
                  isLast={index === features.length - 1}
                  isIDE={feature.title.includes("Code")}
                />
             </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
};
