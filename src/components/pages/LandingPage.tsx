import { HeroSection } from "@/components/sections/HeroSection";
import { FeatureSection, type Feature } from "@/components/sections/FeatureSection";
import { Code, Image as ImageIcon, Mic, Video, Headset } from "lucide-react";
import Link from "next/link";
import { AnimatedCode } from "../common/animations/AnimatedCode";
import { AnimatedImageEditor } from "../common/animations/AnimatedImageEditor";
import { AnimatedVideoEditor } from "../common/animations/AnimatedVideoEditor";
import { AnimatedAudioEditor } from "../common/animations/AnimatedAudioEditor";
import { AnimatedVoiceAssistant } from "../common/animations/AnimatedVoiceAssistant";

const features: Omit<Feature, 'imageUrl' | 'imageHint'>[] = [
  {
    icon: <Headset size={32} className="text-primary" />,
    title: "Don.ai Assistant",
    description: "Your personal AI sidekick. A witty, multi-lingual voice assistant that can search the web, generate images, and help you with your daily tasks, all with a touch of personality. The DON is always at your service.",
    link: "/don-ai-assistant",
    component: <AnimatedVoiceAssistant />
  },
  {
    icon: <ImageIcon size={32} className="text-primary" />,
    title: "Image Don",
    description: "Experience professional-grade photo editing with a comprehensive suite of tools. From complex layer management to precise color correction and advanced filters, Image Don provides the power and flexibility to bring your creative vision to life.",
    link: "/image-don",
    component: <AnimatedImageEditor />
  },
  {
    icon: <Video size={32} className="text-primary" />,
    title: "Video Don",
    description: "Dive into multi-track video editing with a powerful, timeline-based interface. Handle hundreds of video and audio tracks, utilize advanced effects and transitions, and craft compelling stories with the precision of a professional suite.",
    link: "/video-don",
    component: <AnimatedVideoEditor />
  },
  {
    icon: <Mic size={32} className="text-primary" />,
    title: "Music Don",
    description: "Produce, mix, and master your music with a full-featured digital audio workstation. From composing melodies with a rich set of instruments to arranging complex tracks and exporting in high-quality formats, Music Don is your personal recording studio.",
    link: "/music-don",
    component: <AnimatedAudioEditor />
  },
  {
    icon: <Code size={32} className="text-primary" />,
    title: "DON.AI <> Code",
    description: "Supercharge your coding workflow with a powerful AI assistant. Our integrated development environment offers intelligent code completion, in-depth explanations, and automated bug detection to help you write better code, faster.",
    link: "/code-don",
    component: <AnimatedCode />
  },
];


export const LandingPage = () => {
  return (
    <>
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
    </>
  );
};
