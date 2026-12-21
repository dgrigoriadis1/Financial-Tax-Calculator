import { Fragment } from "react";
import { BRAND_NAME } from "@/lib/ui/brand";

/** The word Anna, always in Anna red. Use this everywhere the name appears. */
export function AnnaWord() {
  return <span className="anna">{BRAND_NAME}</span>;
}

/** Renders dictionary copy, turning every {anna} token into <AnnaWord />. */
export function RichText({ text }: { text: string }) {
  const parts = text.split("{anna}");
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <AnnaWord />}
          {part}
        </Fragment>
      ))}
    </>
  );
}
