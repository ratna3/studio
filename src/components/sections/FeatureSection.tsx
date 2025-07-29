"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from 'react';
import { MotionWrapper } from "../common/MotionWrapper";
import { Button } from "../ui/button";
import { ArrowRight } from "lucide-react";

export interface Feature {
  icon: ReactNode;
  title: string;
  description: string;
  imageUrl: string;
  imageHint: string;
  link: string;
}

interface FeatureSectionProps {
  feature: Feature;
  reverse?: boolean;
  isLast?: boolean;
  isIDE?: boolean;
}

export const FeatureSection = ({ feature, reverse = false, isLast = false, isIDE = false }: FeatureSectionProps) => {
  const { icon, title, description, imageUrl, imageHint, link } = feature;

  return (
    <section id={isIDE ? "ide" : undefined} className="relative flex items-center justify-center overflow-hidden py-24 px-4">
      <MotionWrapper className="container mx-auto">
        <div className={`flex flex-col md:flex-row items-center justify-center gap-12 md:gap-16 ${reverse ? 'md:flex-row-reverse' : ''}`}>
          
          <div className="w-full md:w-1/2 lg:w-5/12">
            <Link href={link}>
              <div className="mb-4 flex items-center gap-4">
                {icon}
                <h2 className="font-headline text-3xl md:text-4xl font-bold text-primary neon-glow-primary">{title}</h2>
              </div>
            </Link>
            <p className="text-lg text-muted-foreground leading-relaxed text-balance mb-6">
              {description}
            </p>
            <Link href={link}>
               <Button variant="outline" className="border-accent text-accent hover:bg-accent hover:text-accent-foreground hover:shadow-lg hover:neon-glow-accent transition-all duration-300">
                Get Started <ArrowRight className="ml-2" />
              </Button>
            </Link>
          </div>
          
          <div className="w-full md:w-1/2 lg:w-6/12">
            <Link href={link}>
              <div className="relative aspect-video rounded-lg p-2 card-border-glow bg-card/50">
                 <Image
                  src={imageUrl}
                  alt={title}
                  width={800}
                  height={600}
                  data-ai-hint={imageHint}
                  className="rounded-md object-cover w-full h-full shadow-2xl shadow-primary/10"
                />
              </div>
            </Link>
          </div>

        </div>
      </MotionWrapper>
      {!isLast && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-20 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"></div>}
    </section>
  );
};
