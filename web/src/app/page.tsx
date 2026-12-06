"use client";

import React from "react";
import { MotionConfig } from "motion/react";
import { Navbar } from "@/components/landing/Navbar";
import { CorebitHero } from "@/components/landing/CorebitHero";
import { AuroraVisibility } from "@/components/landing/AuroraVisibility";
import { OptimizationSplit } from "@/components/landing/OptimizationSplit";
import { PricingSection } from "@/components/landing/PricingSection";
import { ClosingMeadow } from "@/components/landing/ClosingMeadow";
import { TrustBar } from "@/components/landing/TrustBar";
import { SocialProof } from "@/components/landing/SocialProof";
import { SecurityCompliance } from "@/components/landing/SecurityCompliance";

export default function LandingPage() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-white text-zinc-950">
        <Navbar />
        <main>
          <CorebitHero />
          <TrustBar />
          <AuroraVisibility />
          <OptimizationSplit />
          <SocialProof />
          <SecurityCompliance />
          <PricingSection />
          <ClosingMeadow />
        </main>
      </div>
    </MotionConfig>
  );
}
