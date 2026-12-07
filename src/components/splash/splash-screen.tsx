"use client";

import { useEffect, useState } from "react";
import { SPLASH_KEY } from "./splash-skip";

const LAMA = 2200;
const LAMA_DIAM = 800;
const W = 965;
const H = 950;

// Layers of the Pelita logo, cut from one 965 × 950 PNG so they line up.
const LAPIS = ["ilustrasi", "tulisan", "api", "tagline"] as const;

/**
 * Logo splash, once per session (PRD Revisi 1 §2): the illustration rises,
 * "Pelita" is brushed on left to right through an SVG mask, the tagline and
 * the flame on the i light up, then it fades. A tap skips it.
 */
export function SplashScreen() {
  const [tampil, setTampil] = useState(true);
  const [diam, setDiam] = useState(false);

  useEffect(() => {
    // Browser-only state (sessionStorage, media query) decides after hydration.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (document.documentElement.dataset.splash === "skip") return setTampil(false);
    sessionStorage.setItem(SPLASH_KEY, "1");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setDiam(still);
    /* eslint-enable react-hooks/set-state-in-effect */
    const timer = setTimeout(() => setTampil(false), still ? LAMA_DIAM : LAMA);
    return () => clearTimeout(timer);
  }, []);

  if (!tampil) return null;
  return (
    <button
      type="button"
      aria-label="Lewati layar pembuka"
      data-diam={diam || undefined}
      className="splash"
      onClick={() => setTampil(false)}
    >
      <svg aria-hidden viewBox="0 75 965 865" className="splash-logo">
        <defs>
          <mask id="splash-goresan" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            {/* One thick brush stroke that winds along the letters. */}
            <path
              className="splash-gores"
              d="M -200 690 C 100 650, 300 730, 480 690 S 820 650, 1170 690"
              pathLength={1}
              fill="none"
              stroke="white"
              strokeWidth={380}
              strokeLinecap="round"
            />
          </mask>
        </defs>
        {LAPIS.map((lapis) => (
          <image
            key={lapis}
            href={`/brand/splash/${lapis}.webp`}
            width={W}
            height={H}
            className={`splash-${lapis}`}
            mask={lapis === "tulisan" ? "url(#splash-goresan)" : undefined}
          />
        ))}
      </svg>
    </button>
  );
}
