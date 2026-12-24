"use client";

import { Suspense, use, useRef } from "react";
import { NameLockupSvg } from "@/components/BrandMark";
import { RichText } from "@/components/RichText";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { screenFor } from "@/lib/opening/footage";
import type { SampleFigures } from "@/lib/opening/sample";
import { formatMoney } from "@/lib/ui/money";
import { useScrollSettle } from "@/lib/ui/settle";
import { useOpeningCut } from "./OpeningStage";

/** The phone's starting tilt in degrees (design step 20: 3° on phones, so the logo, slogan and Start stay clear). */
export const PHONE_TILT = 3;

type Copy = Dictionary["opening"];
const fill = (text: string, vars: Record<string, string>) => Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

function CheckScreen({ full, o, locale }: { full: Promise<SampleFigures>; o: Copy; locale: Locale }) {
  const f = use(full);
  const [cards, rrsp] = f.check.parts;
  return (
    <>
      <p className="opening-screen-big num"><RichText text={fill(o.checkLine, { amount: formatMoney(f.check.total, locale) })} /></p>
      <ul className="opening-screen-list">
        {rrsp.counted && <li><span>{fill(o.checkRrsp, { amount: formatMoney(rrsp.contribution, locale) })}</span><span className="num">{formatMoney(rrsp.amount, locale)}</span></li>}
        {cards.counted && <li><span>{o.checkCards}</span><span className="num">{formatMoney(cards.amount, locale)}</span></li>}
      </ul>
    </>
  );
}

/**
 * The first screen's phone parts (design hand-off step 10, Dec 22, 2026): the white logo and a phone showing the
 * real app screens (Payday, then Money check, one per cut). The footage and its wash sit behind the whole section
 * (OpeningStage, shared with the computer hero); the phone screen stays clear. The slogan, Start and "I already
 * use Anna" come after it on the page (app/page.tsx). The logo starts as the five-layer stack and folds into the
 * A of "Anna" as "nna" fades in (Dimitri, Dec 22, 9:41 AM); Reduce motion shows the full name at once and keeps
 * the phone on Payday. Shown on phones and an iPad upright only (CSS).
 */
export function OpeningPhone({ o, locale, base, full }: { o: Copy; locale: Locale; base: SampleFigures; full: Promise<SampleFigures> }) {
  const { cut } = useOpeningCut();
  const screen = screenFor(cut);
  const money = (n: number) => formatMoney(n, locale);
  // Design step 20: the phone starts tilted and settles flat as you scroll (lib/ui/settle.ts).
  const device = useRef<HTMLDivElement>(null);
  useScrollSettle(device, PHONE_TILT);
  return (
    <div className="opening-art">
      <span className="opening-logo" aria-hidden="true"><NameLockupSvg className="opening-logo-svg logo-fold-svg" /></span>
      {/* The phone shows the app's own screens for the sample person; decoration, so the words after it carry the meaning. */}
      <div className="opening-device" ref={device} aria-hidden="true" data-screen={screen}>
        <div className="opening-screen">
          <p className="opening-screen-tag">{o.sample}</p>
          <div className="opening-screen-page" data-page="payday">
            <p className="opening-screen-title">{o.paydayTitle}</p>
            <p className="opening-screen-big num">{fill(o.paydayLine, { amount: money(base.payday) })}</p>
            <ul className="opening-screen-list">
              <li><span>{o.leftLabel}</span><span className="num">{money(base.left)}</span></li>
              <li><span>{o.goalLabel}</span><span className="num">{fill(o.goalOf, { saved: money(base.goal.saved), target: money(base.goal.target) })}</span></li>
            </ul>
          </div>
          <div className="opening-screen-page" data-page="check">
            <p className="opening-screen-title">{o.checkTitle}</p>
            <Suspense fallback={<p className="opening-screen-big load-line wait-bar" />}>
              <CheckScreen full={full} o={o} locale={locale} />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
