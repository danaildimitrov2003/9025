import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import MagazineViewer from "./components/MagazineViewer";
import SeasonalGround from "./components/SeasonalGround";
import RainstormOverlay from "./components/RainstormOverlay";
import { SEASONS, SEASON_ORDER, getSeasonForPage, IS_DEV, TRANSITION_MS, isRainingOnPage } from "./seasonConfig";
import { seededRand } from "./utils/seededRand";
import "./App.css";

const PDF_PATH = process.env.PUBLIC_URL + "/magazines/magazine.pdf";

/** Generate an array of particle style objects for a given season config */
function buildParticles(pc, season) {
  return Array.from({ length: pc.count }, (_, i) => {
    const r = (offset) => seededRand(i * 17 + offset);
    const left = r(0) * 100;
    const size = pc.sizeMin + r(1) * (pc.sizeMax - pc.sizeMin);
    const duration = pc.speedMin + r(2) * (pc.speedMax - pc.speedMin);
    const delay = -(r(3) * duration);
    const color = pc.colors[Math.floor(r(4) * pc.colors.length)];
    const swayDir = r(5) > 0.5 ? 1 : -1;
    const swayMag = (0.4 + r(6) * 0.6) * pc.swayAmplitude;
    const startRotation = r(7) * 360;
    const spinAmount = (r(8) > 0.5 ? 1 : -1) * (120 + r(9) * 240);

    const topPos = season === "summer"
      ? `${80 + r(11) * 20}vh`
      : "-20px";

    return {
      key: `${season}-${i}`,
      left: `${left}%`,
      width: `${size}px`,
      height: season === "spring" || season === "autumn"
        ? `${size * (0.6 + r(10) * 0.6)}px`
        : `${size}px`,
      animationDuration: `${duration}s`,
      animationDelay: `${delay}s`,
      background: color,
      "--sway": `${swayDir * swayMag}px`,
      "--sway-mid": `${-swayDir * swayMag * 0.6}px`,
      "--spin-start": `${startRotation}deg`,
      "--spin-end": `${startRotation + spinAmount}deg`,
      _topPos: topPos,
    };
  });
}

function ParticleLayer({ season, opacity }) {
  const config = SEASONS[season];
  const particles = useMemo(
    () => buildParticles(config.particles, season),
    [config, season]
  );

  return (
    <div
      className="particles"
      aria-hidden="true"
      style={{
        opacity,
        transition: `opacity ${TRANSITION_MS}ms ease`,
      }}
    >
      {particles.map(({ key, _topPos, ...style }) => (
        <div
          key={key}
          className={`particle particle--${season}`}
          style={{
            ...style,
            animationName: config.particleAnimation,
            animationTimingFunction: "linear",
            animationIterationCount: "infinite",
            top: _topPos,
          }}
        />
      ))}
    </div>
  );
}

function App() {
  const [currentPage, setCurrentPage] = useState(0);
  const [seasonOverride, setSeasonOverride] = useState(null);
  const [rainOverride, setRainOverride] = useState(false);

  // activeSeason: the target season derived from page / override
  const activeSeason = useMemo(() => {
    if (seasonOverride) return seasonOverride;
    return getSeasonForPage(currentPage);
  }, [currentPage, seasonOverride]);

  // displaySeason: the season currently shown (lags activeSeason during transition)
  // prevSeason: the season we're fading out (null when not transitioning)
  const [displaySeason, setDisplaySeason] = useState(activeSeason);
  const [prevSeason, setPrevSeason] = useState(null);
  const transitionTimerRef = useRef(null);

  useEffect(() => {
    if (activeSeason === displaySeason) return;

    // Start transition: keep old season visible as prevSeason, show new as displaySeason
    clearTimeout(transitionTimerRef.current);
    setPrevSeason(displaySeason);
    setDisplaySeason(activeSeason);

    // After the transition duration, unmount the old layer
    transitionTimerRef.current = setTimeout(() => {
      setPrevSeason(null);
    }, TRANSITION_MS);

    return () => clearTimeout(transitionTimerRef.current);
  }, [activeSeason]); // eslint-disable-line react-hooks/exhaustive-deps

  // Apply CSS vars for the incoming season immediately so background gradient
  // transitions via the existing `transition: background 1.2s ease` on .App
  useEffect(() => {
    const root = document.documentElement;
    const vars = SEASONS[activeSeason].vars;
    for (const [prop, value] of Object.entries(vars)) {
      root.style.setProperty(prop, value);
    }
  }, [activeSeason]);

  // Set background image once — CSS can't resolve PUBLIC_URL at build time
  useEffect(() => {
    document.documentElement.style.setProperty(
      '--bg-image',
      `url("${process.env.PUBLIC_URL}/images/background.png")`
    );
  }, []);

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
      setSeasonOverride(next === pageSeason ? null : next);
    }
  };

  const seasonConfig = SEASONS[activeSeason];

  return (
    <div className="App">

      {/* Outgoing season particles — fade out */}
      {prevSeason && prevSeason !== displaySeason && (
        <ParticleLayer key={`prev-${prevSeason}`} season={prevSeason} opacity={0} />
      )}

      {/* Incoming season particles — fade in */}
      <ParticleLayer key={`curr-${displaySeason}`} season={displaySeason} opacity={1} />

      {/* Outgoing SeasonalGround — fade out */}
      {prevSeason && prevSeason !== displaySeason && (
        <SeasonalGround
          key={`prev-ground-${prevSeason}`}
          season={prevSeason}
          opacity={0}
        />
      )}

      {/* Incoming SeasonalGround — fade in.
          Summer uses opacity=1 so mix-blend-mode: screen on the sunbeam
          is NOT isolated to the container (opacity < 1 forces CSS blending isolation).
          Other seasons cap at 0.25 so ground effects stay subtle. */}
      <SeasonalGround
        key={`curr-ground-${displaySeason}`}
        season={displaySeason}
        opacity={displaySeason === 'summer' ? 1 : 0.25}
      />

      {/* Rainstorm overlay — over viewer (z-index 10) */}
      <RainstormOverlay isRainstorm={isRainingOnPage(currentPage) || rainOverride} />

      <main className="app-main">
        <MagazineViewer
          pdfUrl={PDF_PATH}
          onPageChange={handlePageChange}
          activeSeason={activeSeason}
        />
      </main>

      {IS_DEV && (
        <div className="dev-panel">
          <button
            className="season-toggle"
            onClick={cycleSeason}
            title={`Season: ${seasonConfig.label}${seasonOverride ? " (override)" : ""}`}
          >
            <span className="season-toggle-icon">{seasonConfig.icon}</span>
            <span className="season-toggle-label">{seasonConfig.label}</span>
            {seasonOverride && <span className="season-toggle-badge">DEV</span>}
          </button>
          <button
            className={`season-toggle rain-trigger${rainOverride ? " rain-trigger--active" : ""}`}
            onClick={() => setRainOverride((v) => !v)}
            title={rainOverride ? "Stop rain" : "Trigger rainstorm"}
          >
            <span className="season-toggle-icon">&#127783;</span>
            <span className="season-toggle-label">{rainOverride ? "Rain ON" : "Rain"}</span>
            {rainOverride && <span className="season-toggle-badge">DEV</span>}
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
