
"use client";

import Link from "next/link";
import type { ReactNode } from 'react';
import { MotionWrapper } from "../common/MotionWrapper";
import { Button } from "../ui/button";
import { ArrowRight } from "lucide-react";

export interface Feature {
  icon: ReactNode;
  title: string;
  description: string;
  link: string;
  component: ReactNode;
}

interface FeatureSectionProps {
  feature: Feature;
  reverse?: boolean;
  isLast?: boolean;
  isIDE?: boolean;
}

export const FeatureSection = ({ feature, reverse = false, isLast = false, isIDE = false }: FeatureSectionProps) => {
  const { icon, title, description, link, component } = feature;

  return (
    <section id={isIDE ? "ide" : undefined} className="relative flex items-center justify-center overflow-hidden py-24 px-4 group">
      <MotionWrapper className="container mx-auto">
        <div className={`flex flex-col md:flex-row items-center justify-center gap-12 md:gap-16 ${reverse ? 'md:flex-row-reverse' : ''}`}>
          
          <div className="w-full md:w-1/2 lg:w-5/12">
            <div className="mb-4 flex items-center gap-4">
              {icon}
              <h2 className="font-headline text-3xl md:text-4xl font-bold text-primary neon-glow-primary group-hover:text-accent transition-colors duration-300">{title}</h2>
            </div>
            <p className="text-lg text-muted-foreground leading-relaxed text-balance mb-6">
              {description}
            </p>
            <Button variant="outline" className="border-accent text-accent hover:bg-accent hover:text-accent-foreground hover:shadow-lg hover:neon-glow-accent transition-all duration-300 pointer-events-none">
              Get Started <ArrowRight className="ml-2" />
            </Button>
          </div>
          
          <div className="w-full md:w-1/2 lg:w-6/12">
            <div className="relative aspect-video rounded-lg p-2 card-border-glow bg-card/50 group-hover:scale-105 group-hover:shadow-2xl group-hover:shadow-primary/20 transition-all duration-300">
               {component}
            </div>
          </div>

        </div>
      </MotionWrapper>
      {!isLast && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-20 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"></div>}
    </section>
  );
};
