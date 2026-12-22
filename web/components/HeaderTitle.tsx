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
    if (typeof IntersectionObserver === "undefined") return;
    let io: IntersectionObserver | undefined;
    const attach = () => {
      // The first heading that's drawn: the home page carries two first-screen versions and shows one (design step 10).
      const h = Array.from(document.querySelectorAll("main h1")).find((el) => el.getClientRects().length > 0);
      if (!h) return false;
      io = new IntersectionObserver(([e]) => setTitle(e.isIntersecting || e.boundingClientRect.top > 0 ? "" : (h.textContent ?? "").trim()), {
        rootMargin: "-64px 0px 0px 0px",
      });
      io.observe(h);
      return true;
    };
    if (attach()) return () => io?.disconnect();
    // The page's heading can stream in after the header has mounted (CI, Dec 22): watch for it, then stop watching.
    const main = document.getElementById("main");
    const mo = new MutationObserver(() => {
      if (attach()) mo.disconnect();
    });
    if (main) mo.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
    return () => {
      mo.disconnect();
      io?.disconnect();
    };
  }, [pathname]);
  return (
    <span className={`header-title${title ? " on" : ""}`} aria-hidden="true" data-testid="header-title">
      {title}
    </span>
  );
}
