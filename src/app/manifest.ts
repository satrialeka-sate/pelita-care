import type { MetadataRoute } from "next";

// PWA install (PRD §2): installable to the home screen; offline mode is
// out of scope for phase 1, so there is no service worker.
const BG = "#F3F3FD";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pelita Care",
    short_name: "Pelita Care",
    description: "Gerakan Pelita Care RW 03 Cempaka Putih Barat",
    lang: "id",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    theme_color: BG,
    background_color: BG,
    icons: [
      { src: "/brand/app-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/app-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/brand/app-icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
