"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Once the page's heading scrolls under the header, its words fold into the
 * header so you always know where you are. Hidden from screen readers because
 * the heading itself is still on the page.
 */
export function HeaderTitle() {
  const pathname = usePathname();
  const [title, setTitle] = useState("");
  useEffect(() => {
    setTitle("");
    const h = document.querySelector("main h1");
    if (!h || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setTitle(e.isIntersecting || e.boundingClientRect.top > 0 ? "" : (h.textContent ?? "").trim()), {
      rootMargin: "-64px 0px 0px 0px",
    });
    io.observe(h);
    return () => io.disconnect();
  }, [pathname]);
  return (
    <span className={`header-title${title ? " on" : ""}`} aria-hidden="true" data-testid="header-title">
      {title}
    </span>
  );
}
