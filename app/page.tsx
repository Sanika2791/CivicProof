"use client";

import { useState } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import HeroSection from "@/components/landing/HeroSection";
import ValueStatement from "@/components/landing/ValueStatement";
import HowItWorks from "@/components/landing/HowItWorks";
import WhyCivicProof from "@/components/landing/WhyCivicProof";
import ImpactSection from "@/components/landing/ImpactSection";
import DemoGuide, { DemoGuideButton } from "@/components/shared/DemoGuide";

export default function HomePage() {
  const [demoOpen, setDemoOpen] = useState(false);

  return (
    <>
      <Navbar onDemoGuideOpen={() => setDemoOpen(true)} />
      <DemoGuideButton onClick={() => setDemoOpen(true)} />
      <DemoGuide isOpen={demoOpen} onClose={() => setDemoOpen(false)} />

      <main>
        <HeroSection />
        <ValueStatement />
        <HowItWorks />
        <WhyCivicProof />
        <ImpactSection />
      </main>

      <Footer />
    </>
  );
}
