"use client";

import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { NameLockupSvg } from "@/components/BrandMark";
import type { Dictionary } from "@/lib/i18n/dictionaries";

/** The five layers, bottom first: the order they land on the stack (design step 19, moment 1). */
export const STORY_LAYERS = ["check", "payday", "budget", "cards", "goals"] as const;
type LayerId = (typeof STORY_LAYERS)[number];

/** The share of the section's scroll the logo's A takes to fold into the block; the layers share the rest. */
export const STORY_FOLD = 0.2;

/** Where layer i starts and finishes landing, as shares of the section's scroll. */
export function layerSpan(i: number): [number, number] {
  const each = (1 - STORY_FOLD) / STORY_LAYERS.length;
  return [STORY_FOLD + each * i, STORY_FOLD + each * (i + 1)];
}

/**
 * The website's stack story (design step 19, moment 1; Dimitri's Dec 24, 2026 reel). Under the opening stage: the
 * large name logo's A folds into the five-layer block over the first stretch of scroll, then each layer slides in
 * from the side and lands on the stack, its label and one line beside it. It follows the scroll exactly, forwards
 * and back, and never plays on its own (slop sign 19). Pinned for five layers' worth of scrolling. Before the page
 * is running, and with Reduce motion, it shows its end frame: the whole stack with every label.
 */
export function StackStory({ t }: { t: Dictionary }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);
  const scrub = live && !reduce;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  // The name logo folds with its own keyframes (globals.css .logo-fold-svg), paused and set to the scroll.
  const logo = useRef<HTMLDivElement>(null);
  const fold = useTransform(scrollYProgress, [0, STORY_FOLD], [1, 0], { clamp: true });
  useMotionValueEvent(fold, "change", (v) => logo.current?.style.setProperty("--story-fold", String(v)));
  // Start from where the page already is (a reload halfway down keeps its frame).
  useEffect(() => {
    if (scrub) logo.current?.style.setProperty("--story-fold", String(fold.get()));
  }, [scrub, fold]);
  const names = t.opening.layers;
  return (
    <section ref={ref} className="stack-story" data-scrub={scrub ? "true" : undefined} aria-labelledby="stack-story-heading">
      <div className="stack-story-pin">
        <h2 id="stack-story-heading">{t.home.storyHeading}</h2>
        <div className="stack-story-logo" ref={logo} aria-hidden="true">
          <NameLockupSvg className="stack-story-svg logo-fold-svg" />
        </div>
        <ol className="stack-story-layers">
          {STORY_LAYERS.map((id, i) => (
            <Layer key={id} id={id} i={i} name={names[id].name} line={t.home.storyLines[id]} progress={scrollYProgress} scrub={scrub} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function Layer({ id, i, name, line, progress, scrub }: { id: LayerId; i: number; name: string; line: string; progress: MotionValue<number>; scrub: boolean }) {
  const [from, to] = layerSpan(i);
  // Odd layers come from the left, even from the right, so the stack builds from both sides.
  const side = i % 2 === 0 ? 1 : -1;
  const x = useTransform(progress, [from, to], [`${side * 110}%`, "0%"], { clamp: true });
  const shown = useTransform(progress, [from, to], [0, 1], { clamp: true });
  return (
    <motion.li className="stack-story-layer" data-layer={id} style={scrub ? { x, opacity: shown } : undefined}>
      <span className="stack-story-name">{name}</span>
      <span className="stack-story-line">{line}</span>
    </motion.li>
  );
}
