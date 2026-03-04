import React, { useState, useEffect, useRef } from "react";
import "./RainstormOverlay.css";
import { seededRand } from "../utils/seededRand";

/**
 * RainstormOverlay
 * Fullscreen rain layer rendered OVER the viewer (z-index 10).
 * Fades in/out over 1s when isRainstorm toggles.
 *
 * Props:
 *   isRainstorm — boolean
 */

// ─── Rain particle data — stable, seeded ─────────────────────────
const RAIN_COUNT = 120;
const RAIN_PARTICLES = Array.from({ length: RAIN_COUNT }, (_, i) => {
  const left     = seededRand(i * 7)           * 100;
  const width    = 1 + seededRand(i * 7 + 1)  * 1;
  const height   = 18 + seededRand(i * 7 + 2) * 22;
  const duration = 0.4 + seededRand(i * 7 + 3) * 0.35;
  const delay    = -(seededRand(i * 7 + 4)    * duration);
  const alpha    = 0.25 + seededRand(i * 7 + 5) * 0.35;
  return { left, width, height, duration, delay, alpha };
});

const RAIN_FADE_MS = 1000;

export default function RainstormOverlay({ isRainstorm }) {
  // mounted: overlay is in the DOM; visible: opacity transition target
  const [rainMounted, setRainMounted] = useState(isRainstorm);
  const [rainVisible, setRainVisible] = useState(isRainstorm);
  const fadeOutTimerRef               = useRef(null);

  useEffect(() => {
    clearTimeout(fadeOutTimerRef.current);

    if (isRainstorm) {
      // Mount first, then trigger CSS opacity transition on next frame
      setRainMounted(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setRainVisible(true));
      });
    } else {
      // Fade out, then unmount after transition completes
      setRainVisible(false);
      fadeOutTimerRef.current = setTimeout(() => {
        setRainMounted(false);
      }, RAIN_FADE_MS);
    }

    return () => clearTimeout(fadeOutTimerRef.current);
  }, [isRainstorm]);

  if (!rainMounted) return null;

  return (
    <div
      className="rainstorm-overlay"
      aria-hidden="true"
      style={{ opacity: rainVisible ? 1 : 0, transition: `opacity ${RAIN_FADE_MS}ms ease` }}
    >
      <div className="rain-tint" />
      {RAIN_PARTICLES.map((p, i) => (
        <div
          key={i}
          className="rain-particle"
          style={{
            left:              `${p.left}%`,
            width:             `${p.width}px`,
            height:            `${p.height}px`,
            opacity:           p.alpha,
            animationDuration: `${p.duration}s`,
            animationDelay:    `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
