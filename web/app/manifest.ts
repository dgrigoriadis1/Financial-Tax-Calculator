import type { MetadataRoute } from "next";

/** Lets people add Anna to their home screen (Dimitri's pick, Dec 19, 2026). It opens full screen on the dashboard. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Anna",
    short_name: "Anna",
    description: "Your whole financial picture, in one place.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#f7f3ee",
    theme_color: "#1b3a2d",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
