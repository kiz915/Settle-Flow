"use client";

import React, { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/utils";

interface BentoCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  delay?: number;
  tilt?: boolean;
  borderBeam?: boolean;
}

export function BentoCard({
  children,
  className = "",
  spotlightColor = "rgba(99, 102, 241, 0.16)",
  delay = 0,
  tilt = true,
  borderBeam = false,
}: BentoCardProps) {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const normX = useMotionValue(0);
  const normY = useMotionValue(0);
  const smoothX = useSpring(normX, { stiffness: 240, damping: 24 });
  const smoothY = useSpring(normY, { stiffness: 240, damping: 24 });
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [4, -4]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-4, 4]);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMousePosition({ x, y });
    if (tilt && rect.width > 0 && rect.height > 0) {
      normX.set(x / rect.width - 0.5);
      normY.set(y / rect.height - 0.5);
    }
  }

  function handleMouseLeave() {
    setIsHovered(false);
    normX.set(0);
    normY.set(0);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      style={tilt ? { rotateX, rotateY, transformPerspective: 1000 } : undefined}
      whileHover={{ y: -4 }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      className={cn(
        "relative rounded-2xl bg-zinc-900/45 border border-white/[0.08] backdrop-blur-xl shadow-[0_16px_48px_rgba(0,0,0,0.45)] overflow-hidden transition-colors duration-300 hover:border-white/[0.16]",
        className
      )}
    >
      {borderBeam && (
        <motion.div
          aria-hidden="true"
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          className="pointer-events-none absolute -inset-[120%] opacity-35"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg 280deg, rgba(99,102,241,0.75) 320deg, rgba(16,185,129,0.75) 360deg)",
          }}
        />
      )}
      {borderBeam && (
        <div className="pointer-events-none absolute inset-[1px] rounded-[15px] bg-[#0a0b10]" />
      )}
      <div
        className="pointer-events-none absolute -inset-px rounded-2xl transition-opacity duration-300 z-[1]"
        style={{
          opacity: isHovered ? 1 : 0,
          background: `radial-gradient(420px circle at ${mousePosition.x}px ${mousePosition.y}px, ${spotlightColor}, transparent 75%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

interface KineticTextProps {
  text: string;
  className?: string;
  delay?: number;
}

export function KineticText({ text, className = "", delay = 0 }: KineticTextProps) {
  const words = text.split(" ");
  return (
    <span className={cn("inline-flex flex-wrap justify-center gap-x-[0.26em]", className)}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{
            duration: 0.45,
            delay: delay + idx * 0.045,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="inline-block"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

interface AnimatedCounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}

export function AnimatedCounter({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
}: AnimatedCounterProps) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let frame = 0;
    const totalFrames = 32;
    const start = display;
    const diff = value - start;

    const timer = setInterval(() => {
      frame += 1;
      const progress = 1 - Math.pow(1 - frame / totalFrames, 3);
      setDisplay(start + diff * progress);
      if (frame >= totalFrames) {
        setDisplay(value);
        clearInterval(timer);
      }
    }, 18);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString("en-US");

  return (
    <span className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
