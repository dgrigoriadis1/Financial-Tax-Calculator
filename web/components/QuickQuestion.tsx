"use client";

import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/Card";
import { RichText } from "@/components/RichText";

export interface QuickOption {
  id: string;
  label: string;
  /** What the pick says back, in one or two sentences. */
  reply: string;
  /** The next useful page, and the words for its link. */
  href?: string;
  link?: string;
  /** A field on this page to move to, for an answer that's typed right here. */
  focus?: string;
  /** What the answer adds to the profile (only from a client component). */
  onPick?: () => void;
}

/**
 * "One quick question" (design hand-off step 4, item 5; canvas base pages Rate change, Family,
 * Feedback). Dimitri, Dec 21, 2026: "if you're on a simple tool, try and fill up the space as much
 * as possible to at least cover one screen length, if theres not enough info, maybe you can prompt
 * with a simple question or a redirection". A thin page ends with one easy question; each answer
 * says one plain thing about the person's own picture and points to the page that adds it to the
 * profile, or moves to the field on this page that does. Picking sends nothing anywhere.
 */
export function QuickQuestion({ name, heading, question, options, note }: { name: string; heading: string; question: string; options: QuickOption[]; note: string }) {
  const [picked, setPicked] = useState<string | null>(null);
  const opt = options.find((o) => o.id === picked);
  const id = `quick-${name}`;
  return (
    <Card as="section" className="space-above" aria-labelledby={id} data-quick={name}>
      <h2 id={id} className="minor">{heading}</h2>
      <fieldset>
        <legend><RichText text={question} /></legend>
        <div className="choice-list">
          {options.map((o) => (
            <label key={o.id} className="choice">
              <input
                type="radio"
                name={id}
                checked={picked === o.id}
                onChange={() => {
                  setPicked(o.id);
                  o.onPick?.();
                  if (o.focus) document.getElementById(o.focus)?.focus();
                }}
              />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <p aria-live="polite" aria-atomic="true">
        {opt && (
          <>
            <RichText text={opt.reply} />
            {opt.href && opt.link && (
              <>
                {" "}
                <Link href={opt.href}>{opt.link}</Link>
              </>
            )}
          </>
        )}
      </p>
      <p className="muted flush-bottom"><RichText text={note} /></p>
    </Card>
  );
}
