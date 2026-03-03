import React, { useState, useEffect, useCallback, useMemo } from "react";
import MagazineViewer from "./components/MagazineViewer";
import { SEASONS, SEASON_ORDER, getSeasonForPage, IS_DEV } from "./seasonConfig";
import "./App.css";

const PDF_PATH = process.env.PUBLIC_URL + "/magazines/magazine.pdf";

/** Seeded pseudo-random — stable per index so particles don't re-randomize on re-render */
function seededRand(seed) {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

/** Generate an array of particle style objects for a given season config */
function buildParticles(pc, season) {
  return Array.from({ length: pc.count }, (_, i) => {
    const r = (offset) => seededRand(i * 17 + offset);
    const left = r(0) * 100;                                   // % across screen
    const size = pc.sizeMin + r(1) * (pc.sizeMax - pc.sizeMin);
    const duration = pc.speedMin + r(2) * (pc.speedMax - pc.speedMin);
    const delay = -(r(3) * duration);                          // negative = already mid-fall
    const color = pc.colors[Math.floor(r(4) * pc.colors.length)];
    const swayDir = r(5) > 0.5 ? 1 : -1;                     // sway left or right
    const swayMag = (0.4 + r(6) * 0.6) * pc.swayAmplitude;   // varied amplitude
    const startRotation = r(7) * 360;
    const spinAmount = (r(8) > 0.5 ? 1 : -1) * (120 + r(9) * 240);

    return {
      key: `${season}-${i}`,
      left: `${left}%`,
      width: `${size}px`,
      height: season === "spring" || season === "autumn"
        ? `${size * (0.6 + r(10) * 0.6)}px`  // petals/leaves are non-square
        : `${size}px`,
      animationDuration: `${duration}s`,
      animationDelay: `${delay}s`,
      background: color,
      // sway and spin encoded as CSS custom properties for use in keyframes
      "--sway": `${swayDir * swayMag}px`,
      "--sway-mid": `${-swayDir * swayMag * 0.6}px`,
      "--spin-start": `${startRotation}deg`,
      "--spin-end": `${startRotation + spinAmount}deg`,
    };
  });
}

function App() {
  const [currentPage, setCurrentPage] = useState(0);
  const [seasonOverride, setSeasonOverride] = useState(null);

  const activeSeason = useMemo(() => {
    if (seasonOverride) return seasonOverride;
    return getSeasonForPage(currentPage);
  }, [currentPage, seasonOverride]);

  const seasonConfig = SEASONS[activeSeason];

  // Apply season CSS vars to :root whenever the active season changes
  useEffect(() => {
    const root = document.documentElement;
    const vars = seasonConfig.vars;
    for (const [prop, value] of Object.entries(vars)) {
      root.style.setProperty(prop, value);
    }
  }, [seasonConfig]);

  const handlePageChange = useCallback((page) => {
    setCurrentPage(page);
  }, []);

  const cycleSeason = () => {
    if (!seasonOverride) {
      const currentIndex = SEASON_ORDER.indexOf(getSeasonForPage(currentPage));
      const nextIndex = (currentIndex + 1) % SEASON_ORDER.length;
      setSeasonOverride(SEASON_ORDER[nextIndex]);
    } else {
      const currentIndex = SEASON_ORDER.indexOf(seasonOverride);
      const nextIndex = (currentIndex + 1) % SEASON_ORDER.length;
      const pageSeason = getSeasonForPage(currentPage);
      const next = SEASON_ORDER[nextIndex];
      if (next === pageSeason) {
        setSeasonOverride(null);
      } else {
        setSeasonOverride(next);
      }
    }
  };

  const particles = useMemo(
    () => buildParticles(seasonConfig.particles, activeSeason),
    [seasonConfig, activeSeason]
  );

  return (
    <div className="App">
      <div className="particles" aria-hidden="true">
        {particles.map(({ key, ...style }) => (
          <div
            key={key}
            className={`particle particle--${activeSeason}`}
            style={{
              ...style,
              animationName: seasonConfig.particleAnimation,
              animationTimingFunction: "linear",
              animationIterationCount: "infinite",
              top: "-20px",
            }}
          />
        ))}
      </div>

      <main className="app-main">
        <MagazineViewer pdfUrl={PDF_PATH} onPageChange={handlePageChange} />
      </main>

      {IS_DEV && (
        <button
          className="season-toggle"
          onClick={cycleSeason}
          title={`Season: ${seasonConfig.label}${seasonOverride ? " (override)" : ""}`}
        >
          <span className="season-toggle-icon">{seasonConfig.icon}</span>
          <span className="season-toggle-label">{seasonConfig.label}</span>
          {seasonOverride && <span className="season-toggle-badge">DEV</span>}
        </button>
      )}
    </div>
  );
}

export default App;
