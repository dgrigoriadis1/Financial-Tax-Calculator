import type { MetadataRoute } from "next";
import { BRAND_NAME } from "@/lib/ui/brand";

/** Lets people add Anna to their home screen (Dimitri's pick, Dec 19, 2026). It opens full screen on the dashboard. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND_NAME,
    short_name: BRAND_NAME,
    description: "Your whole financial picture, in one place.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    // Stack Glass page colour (design hand-off, Dec 21, 2026); the icons are the block mark on it.
    background_color: "#ECEBF0",
    theme_color: "#ECEBF0",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
