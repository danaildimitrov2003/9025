/**
 * Season configuration for the magazine viewer.
 *
 * Each season defines:
 * - pageRange: [start, end] (1-indexed, inclusive) pages from the PDF
 * - CSS custom properties for background gradient, accent, text, particles, etc.
 * - particleAnimation: the keyframe animation name to use
 */

export const SEASONS = {
  winter: {
    label: "Winter",
    icon: "\u2744",
    pageRange: [1, 10],
    vars: {
      "--bg-deep": "#1a2a2e",
      "--bg-mid": "#213438",
      "--bg-surface": "#2a3d42",
      "--bg-elevated": "#314850",
      "--accent": "#5a9aa8",
      "--accent-muted": "#4a8090",
      "--text-primary": "#c8dde2",
      "--text-secondary": "#8aabb5",
      "--text-faint": "#5e8690",
      "--border-frost": "rgba(90, 154, 168, 0.2)",
      "--border-frost-hover": "rgba(90, 154, 168, 0.35)",
      "--glass-bg": "rgba(33, 52, 56, 0.7)",
      "--glass-bg-hover": "rgba(42, 61, 66, 0.85)",
      "--particle-color": "rgba(90, 154, 168, 0.4)",
    },
    particleAnimation: "snowfall",
    // Particle generation config
    particles: {
      count: 60,
      // shape: 'circle' | 'oval' | 'leaf' | 'petal'
      shape: "circle",
      // size range [min, max] in px
      sizeMin: 3,
      sizeMax: 9,
      // fall speed range [min, max] in seconds per full screen height
      speedMin: 6,
      speedMax: 14,
      // horizontal sway amplitude in px (used in keyframe)
      swayAmplitude: 18,
      // opacity range
      opacityMin: 0.4,
      opacityMax: 0.85,
      // colors (picked randomly per particle)
      colors: [
        "rgba(220, 235, 245, 0.9)",
        "rgba(200, 220, 240, 0.8)",
        "rgba(180, 210, 235, 0.7)",
        "rgba(240, 245, 255, 0.95)",
      ],
    },
  },
  spring: {
    label: "Spring",
    icon: "\uD83C\uDF38",
    pageRange: [11, 20],
    vars: {
      "--bg-deep": "#1a2e1f",
      "--bg-mid": "#213828",
      "--bg-surface": "#2a4232",
      "--bg-elevated": "#315038",
      "--accent": "#6aad7a",
      "--accent-muted": "#58966a",
      "--text-primary": "#cce2d0",
      "--text-secondary": "#8ab598",
      "--text-faint": "#5e9070",
      "--border-frost": "rgba(106, 173, 122, 0.2)",
      "--border-frost-hover": "rgba(106, 173, 122, 0.35)",
      "--glass-bg": "rgba(33, 56, 40, 0.7)",
      "--glass-bg-hover": "rgba(42, 66, 50, 0.85)",
      "--particle-color": "rgba(255, 182, 193, 0.5)",
    },
    particleAnimation: "petalfall",
    particles: {
      count: 35,
      shape: "petal",
      sizeMin: 5,
      sizeMax: 13,
      speedMin: 8,
      speedMax: 18,
      swayAmplitude: 45,
      opacityMin: 0.4,
      opacityMax: 0.75,
      colors: [
        "rgba(255, 182, 193, 0.8)",
        "rgba(255, 160, 180, 0.7)",
        "rgba(255, 200, 210, 0.75)",
        "rgba(240, 150, 170, 0.65)",
        "rgba(255, 220, 230, 0.6)",
      ],
    },
  },
  summer: {
    label: "Summer",
    icon: "\u2600",
    pageRange: [21, 30],
    vars: {
      "--bg-deep": "#2e2516",
      "--bg-mid": "#38301c",
      "--bg-surface": "#423a22",
      "--bg-elevated": "#504828",
      "--accent": "#d4a54a",
      "--accent-muted": "#b8923e",
      "--text-primary": "#e8dcc0",
      "--text-secondary": "#b5a07a",
      "--text-faint": "#90785a",
      "--border-frost": "rgba(212, 165, 74, 0.2)",
      "--border-frost-hover": "rgba(212, 165, 74, 0.35)",
      "--glass-bg": "rgba(56, 48, 28, 0.7)",
      "--glass-bg-hover": "rgba(66, 58, 34, 0.85)",
      "--particle-color": "rgba(255, 220, 100, 0.35)",
    },
    particleAnimation: "dustdrift",
    particles: {
      count: 25,
      shape: "circle",
      sizeMin: 2,
      sizeMax: 5,
      speedMin: 18,
      speedMax: 35,
      swayAmplitude: 30,
      opacityMin: 0.2,
      opacityMax: 0.5,
      colors: [
        "rgba(255, 220, 100, 0.5)",
        "rgba(255, 200, 60, 0.4)",
        "rgba(240, 180, 40, 0.35)",
        "rgba(255, 240, 150, 0.45)",
      ],
    },
  },
  autumn: {
    label: "Autumn",
    icon: "\uD83C\uDF42",
    pageRange: [31, 40],
    vars: {
      "--bg-deep": "#2e1e16",
      "--bg-mid": "#38261c",
      "--bg-surface": "#422e22",
      "--bg-elevated": "#503828",
      "--accent": "#c47a3a",
      "--accent-muted": "#a86830",
      "--text-primary": "#e2d0c0",
      "--text-secondary": "#b59070",
      "--text-faint": "#906850",
      "--border-frost": "rgba(196, 122, 58, 0.2)",
      "--border-frost-hover": "rgba(196, 122, 58, 0.35)",
      "--glass-bg": "rgba(56, 38, 28, 0.7)",
      "--glass-bg-hover": "rgba(66, 46, 34, 0.85)",
      "--particle-color": "rgba(196, 122, 58, 0.45)",
    },
    particleAnimation: "leaffall",
    particles: {
      count: 30,
      shape: "leaf",
      sizeMin: 7,
      sizeMax: 16,
      speedMin: 5,
      speedMax: 11,
      swayAmplitude: 60,
      opacityMin: 0.5,
      opacityMax: 0.9,
      colors: [
        "rgba(196, 100, 30, 0.85)",
        "rgba(210, 130, 40, 0.8)",
        "rgba(180, 80, 20, 0.8)",
        "rgba(230, 150, 50, 0.75)",
        "rgba(160, 70, 15, 0.85)",
        "rgba(220, 110, 35, 0.7)",
      ],
    },
  },
};

export const SEASON_ORDER = ["winter", "spring", "summer", "autumn"];

/**
 * Given a 0-indexed page number, return the season key for that page.
 * Falls back to 'winter' if the page is outside all defined ranges.
 */
export function getSeasonForPage(pageIndex) {
  const pageNum = pageIndex + 1; // convert to 1-indexed
  for (const key of SEASON_ORDER) {
    const [start, end] = SEASONS[key].pageRange;
    if (pageNum >= start && pageNum <= end) {
      return key;
    }
  }
  // Beyond all ranges: use the last season whose range start is <= pageNum
  for (let i = SEASON_ORDER.length - 1; i >= 0; i--) {
    if (pageNum >= SEASONS[SEASON_ORDER[i]].pageRange[0]) {
      return SEASON_ORDER[i];
    }
  }
  return "winter";
}

export const IS_DEV = process.env.REACT_APP_MODE === "dev";
