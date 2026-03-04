# 9025

A personal photo magazine — phone photos from 2025, sorted by season, presented as an atmospheric flipbook.

## What it is

9025 is a React web app that displays a curated PDF photo magazine with a fullscreen seasonal environment layered behind and around the viewer. As you page through the magazine, the background, particles, and weather effects shift to match the season each section of photos was taken in.

## Seasons

| Season | Background | Atmosphere |
|--------|-----------|------------|
| Winter | Deep arctic teal | 70 white micro-particle snowfall with blur glow |
| Spring | Pastel mint-green | 30 pink petal particles with gentle drift; bloom filter on photos |
| Summer | Warm golden ochre | Sun beam (conic gradient, top-right); heat haze oscillating bands; rising dust motes |
| Autumn | Deep amber-umber | 32 3D-flipping leaf particles in burnt sienna, ochre, and deep umber |

## Weather

Page 9 triggers a rainstorm: 120 individual rain streaks fall over the viewer with a dark atmospheric tint. The overlay fades in and out over 1 second.

## Dev mode

Set `REACT_APP_MODE=dev` in `.env` to enable the dev panel (right side of screen):

- **Season button** — cycles through all four seasons regardless of page
- **Rain button** — toggles the rainstorm overlay on/off

## Running locally

```
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

## Building

```
npm run build
```

## Stack

- React (Create React App)
- PDF rendered via `react-pdf`
- All visual effects are pure CSS — particles, keyframe animations, gradients, blend modes. No canvas, no WebGL, no icon libraries.
