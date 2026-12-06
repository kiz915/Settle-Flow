"use client";

import React from "react";
import { MotionConfig } from "motion/react";
import { Navbar } from "@/components/landing/Navbar";
import { CorebitHero } from "@/components/landing/CorebitHero";
import { AuroraVisibility } from "@/components/landing/AuroraVisibility";
import { OptimizationSplit } from "@/components/landing/OptimizationSplit";
import { PricingSection } from "@/components/landing/PricingSection";
import { ClosingMeadow } from "@/components/landing/ClosingMeadow";

export default function LandingPage() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-white text-zinc-950">
        <Navbar />
        <main>
          <CorebitHero />
          <AuroraVisibility />
          <OptimizationSplit />
          <PricingSection />
          <ClosingMeadow />
        </main>
      </div>
    </MotionConfig>
  );
}
