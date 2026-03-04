import React from "react";
import "./SeasonalGround.css";
import { TRANSITION_MS } from "../seasonConfig";
import { seededRand } from "../utils/seededRand";

// ─── Heat haze band data ──────────────────────────────────────────
const HAZE_BANDS = 9;
const HAZE_BAND_DATA = Array.from({ length: HAZE_BANDS }, (_, i) => {
  const top   = (i / HAZE_BANDS) * 100;
  const speed = 2.5 + seededRand(i * 11) * 4;
  const delay = seededRand(i * 11 + 1) * -3;
  const gap   = 12 + Math.floor(seededRand(i * 11 + 2) * 16);
  const alpha = 0.04 + seededRand(i * 11 + 3) * 0.06;
  return { top, speed, delay, gap, alpha };
});

export default function SeasonalGround({ season, opacity = 1 }) {
  return (
    <div
      className={`seasonal-ground seasonal-ground--${season}`}
      aria-hidden="true"
      style={{ opacity, transition: `opacity ${TRANSITION_MS}ms ease` }}
    >

      {/* ══ SUMMER: Sun beam (conic gradient, top-right → bottom-left) */}
      {season === "summer" && (
        <div className="summer-sunbeam" aria-hidden="true" />
      )}

      {/* ══ SUMMER: Heat haze overlay ══════════════════════════════ */}
      {season === "summer" && (
        <div className="summer-layer">
          <div className="heat-haze-overlay">
            <div className="heat-haze-pass" />
            {HAZE_BAND_DATA.map((band, i) => (
              <div
                key={i}
                className="heat-haze-band"
                style={{
                  top:             `${band.top}%`,
                  "--haze-speed":  `${band.speed}s`,
                  "--haze-delay":  `${band.delay}s`,
                  backgroundImage: `repeating-linear-gradient(
                    92deg,
                    transparent 0px,
                    transparent ${band.gap}px,
                    rgba(255, 220, 80, ${band.alpha}) ${band.gap + 1}px,
                    transparent ${band.gap + 2}px
                  )`,
                }}
              />
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
