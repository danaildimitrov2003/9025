/**
 * Season configuration for the magazine viewer.
 *
 * Each season defines:
 * - pageRange: [start, end] (1-indexed, inclusive) pages from the PDF
 * - vars: CSS custom properties for background gradient, accent, and text
 * - particleAnimation: the keyframe animation name to use
 * - particles: generation config consumed by buildParticles() in App.js
 */

export const SEASONS = {
  winter: {
    label: "Winter",
    icon: "\u2744",
    pageRange: [1, 25],
    vars: {
      "--bg-deep":       "#1a2a2e",
      "--bg-mid":        "#213438",
      "--bg-surface":    "#2a3d42",
      "--bg-elevated":   "#314850",
      "--accent":        "#5a9aa8",
      "--text-primary":  "#c8dde2",
      "--text-secondary":"#8aabb5",
      "--text-faint":    "#5e8690",
    },
    particleAnimation: "snowfall",
    particles: {
      count: 70,
      sizeMin: 2,
      sizeMax: 4,
      speedMin: 7,
      speedMax: 18,
      swayAmplitude: 20,
      // semi-transparent white, slight blue tint variants
      colors: [
        "rgba(255, 255, 255, 0.92)",
        "rgba(240, 248, 255, 0.88)",
        "rgba(220, 235, 255, 0.82)",
        "rgba(255, 255, 255, 0.96)",
        "rgba(210, 230, 250, 0.78)",
      ],
    },
  },
  spring: {
    label: "Spring",
    icon: "\uD83C\uDF38",
    pageRange: [26, 50],
    vars: {
      // Cherry blossom — deep plum dusk into soft blush pink
      "--bg-deep":       "#2a1820",
      "--bg-mid":        "#6a304c",
      "--bg-surface":    "#b86888",
      "--bg-elevated":   "#e8aac4",
      "--accent":        "#ff80b0",
      "--text-primary":  "#fff0f5",
      "--text-secondary":"#f0c8d8",
      "--text-faint":    "#c890a8",
    },
    particleAnimation: "petalfall",
    particles: {
      count: 30,
      sizeMin: 4,
      sizeMax: 9,
      // slower fall — petals float rather than race
      speedMin: 10,
      speedMax: 20,
      swayAmplitude: 30,
      // #FFB7C5 family
      colors: [
        "#FFB7C5",
        "rgba(255, 183, 197, 0.85)",
        "rgba(255, 165, 185, 0.8)",
        "rgba(255, 200, 215, 0.82)",
        "rgba(245, 150, 175, 0.78)",
        "rgba(255, 210, 220, 0.72)",
      ],
    },
  },
  summer: {
    label: "Summer",
    icon: "\u2600",
    pageRange: [51, 75],
    vars: {
      // Warm straw afternoon — muted golden ochre, not neon yellow
      "--bg-deep":       "#7a4e08",
      "--bg-mid":        "#a86e18",
      "--bg-surface":    "#c8902e",
      "--bg-elevated":   "#daa84a",
      "--accent":        "#c07a10",
      "--text-primary":  "#2c1600",
      "--text-secondary":"#5a3008",
      "--text-faint":    "#8a5820",
    },
    particleAnimation: "dustdrift",
    particles: {
      count: 22,
      sizeMin: 1,
      sizeMax: 3,
      speedMin: 18,
      speedMax: 40,
      swayAmplitude: 28,
      // muted warm dust motes — ochre and straw
      colors: [
        "rgba(240, 220, 140, 0.6)",
        "rgba(220, 190, 80, 0.5)",
        "rgba(245, 230, 160, 0.55)",
        "rgba(210, 175, 60, 0.45)",
      ],
    },
  },
  autumn: {
    label: "Autumn",
    icon: "\uD83C\uDF42",
    pageRange: [76, 100],
    vars: {
      "--bg-deep":       "#2e1e16",
      "--bg-mid":        "#38261c",
      "--bg-surface":    "#422e22",
      "--bg-elevated":   "#503828",
      "--accent":        "#c47a3a",
      "--text-primary":  "#e2d0c0",
      "--text-secondary":"#b59070",
      "--text-faint":    "#906850",
    },
    particleAnimation: "leaffall",
    particles: {
      count: 32,
      sizeMin: 8,
      sizeMax: 18,
      speedMin: 5,
      speedMax: 12,
      swayAmplitude: 65,
      // 3 distinct organic leaf color families:
      // burnt sienna (warm red-brown), ochre (golden-amber), deep umber (dark brown-red)
      colors: [
        // Burnt sienna family
        "rgba(183, 65, 14, 0.88)",
        "rgba(196, 78, 20, 0.85)",
        // Ochre / golden amber family
        "rgba(212, 140, 30, 0.82)",
        "rgba(228, 160, 45, 0.78)",
        // Deep umber family
        "rgba(120, 52, 10, 0.90)",
        "rgba(145, 62, 18, 0.86)",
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

  if (pageNum >= 201 && pageNum <= 203) {
    return "winter";
  }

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

/** Duration in ms for season crossfade transitions */
export const TRANSITION_MS = 1200;

export const TOTAL_PAGES = 203;

export function isRainingOnPage(pageIndex) {
  return pageIndex === 9; // 0-indexed for page 10
}
