import { TOTAL_PAGES } from "../seasonConfig";
import React, { useState, useRef, useCallback, useEffect } from "react";
import * as pdfjs from "pdfjs-dist";

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

/**
 * LRU cache for rendered page data URLs.
 * Keeps at most `maxSize` pages in memory — evicts the least-recently-used
 * entry when a new page is added beyond the limit.
 */
class PageCache {
  constructor(maxSize = 25) {
    this.maxSize = maxSize;
    this.cache = new Map(); // key → dataUrl (Map preserves insertion order)
  }

  get(key) {
    if (!this.cache.has(key)) return null;
    // Move to end (most recently used)
    const val = this.cache.get(key);
    this.cache.delete(key);
    this.cache.set(key, val);
    return val;
  }

  set(key, value) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxSize) {
      // Evict oldest (first key)
      const oldest = this.cache.keys().next().value;
      this.cache.delete(oldest);
    }
    this.cache.set(key, value);
  }

  has(key) {
    return this.cache.has(key);
  }
}

function MagazineViewer({ pdfUrl, onPageChange, activeSeason }) {
  const [pdf, setPdf] = useState(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [flipDir, setFlipDir] = useState(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 400, height: 566 });
  const [initialLoad, setInitialLoad] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  // Track which pages are currently being rendered (by page index)
  const [renderingPages, setRenderingPages] = useState({});
  // Trigger re-renders when cache is updated
  const [cacheVersion, setCacheVersion] = useState(0);

  const dimensionsRef = useRef(dimensions);
  const flipPageRef = useRef(null);
  const pendingPageRef = useRef(null);
  const pageCacheRef = useRef(new PageCache(25));
  // Track in-flight render promises to avoid duplicate work
  const renderingRef = useRef({});

  const totalPages = TOTAL_PAGES;
  const isFirst = currentPage === 0;
  const isLast = totalPages > 0 && currentPage >= totalPages - 1;

  useEffect(() => {
    dimensionsRef.current = dimensions;
  }, [dimensions]);

  // Responsive sizing
  useEffect(() => {
    function updateDimensions() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mobile = vw < 768;
      setIsMobile(mobile);

      const availableHeight = mobile ? vh - 60 : vh - 100;
      const availableWidth = mobile ? vw - 24 : vw - 160;
      const ratio = 1.414;

      let pageWidth = availableHeight / ratio;
      if (pageWidth > availableWidth) {
        pageWidth = availableWidth;
      }

      const pageHeight = pageWidth * ratio;

      setDimensions({
        width: Math.floor(Math.max(pageWidth, 260)),
        height: Math.floor(Math.max(pageHeight, 370)),
      });
    }

    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, []);

  // Load PDF document
  useEffect(() => {
    if (!pdfUrl) return;
    pdfjs.getDocument(pdfUrl).promise.then(setPdf).catch(err => {
      console.error("Failed to get PDF document:", err);
      setLoadError(err.message || String(err));
    });
  }, [pdfUrl]);

  /**
   * Render a single page to a JPEG data URL and store in the LRU cache.
   * Returns the data URL. Uses 1.5x scale (down from 2x) and 0.85 JPEG quality
   * to cut memory usage roughly in half per page.
   */
  const renderPage = useCallback(async (pageNumber) => {
    if (!pdf || pageNumber < 1 || pageNumber > totalPages) return null;

    const pageIndex = pageNumber - 1;

    // Already cached
    const cached = pageCacheRef.current.get(pageIndex);
    if (cached) return cached;

    // Already rendering — return existing promise
    if (renderingRef.current[pageIndex]) {
      return renderingRef.current[pageIndex];
    }

    const promise = (async () => {
      setRenderingPages(prev => ({ ...prev, [pageIndex]: true }));
      try {
        const page = await pdf.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 1 });
        // 1.5x instead of 2x — still sharp on most screens, ~44% less pixels
        const scale = (dimensionsRef.current.width * 1.5) / viewport.width;
        const scaledViewport = page.getViewport({ scale });

        const canvas = document.createElement("canvas");
        canvas.width = scaledViewport.width;
        canvas.height = scaledViewport.height;
        const ctx = canvas.getContext("2d");

        await page.render({ canvasContext: ctx, viewport: scaledViewport }).promise;
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);

        // Release canvas memory
        canvas.width = 0;
        canvas.height = 0;

        pageCacheRef.current.set(pageIndex, dataUrl);
        setCacheVersion(v => v + 1);
        return dataUrl;
      } catch (err) {
        console.error(`Failed to render page ${pageNumber}:`, err);
        return null;
      } finally {
        delete renderingRef.current[pageIndex];
        setRenderingPages(prev => {
          const next = { ...prev };
          delete next[pageIndex];
          return next;
        });
      }
    })();

    renderingRef.current[pageIndex] = promise;
    return promise;
  }, [pdf, totalPages]);

  /**
   * Preload a small window of pages around the current page.
   * Only renders pages not already cached.
   */
  const preloadAround = useCallback((pageIndex) => {
    if (!pdf) return;
    // Preload: current page, +1, +2, -1 (prioritize forward)
    const targets = [pageIndex, pageIndex + 1, pageIndex + 2, pageIndex - 1];
    for (const idx of targets) {
      const pageNum = idx + 1;
      if (pageNum >= 1 && pageNum <= totalPages && !pageCacheRef.current.has(idx) && !renderingRef.current[idx]) {
        renderPage(pageNum);
      }
    }
  }, [pdf, totalPages, renderPage]);

  // Initial load: just render the first page, then dismiss loading screen
  useEffect(() => {
    if (!pdf || !initialLoad) return;
    renderPage(1).then(() => setInitialLoad(false));
  }, [pdf, initialLoad, renderPage]);

  // Preload neighbours whenever current page changes
  useEffect(() => {
    if (!pdf || initialLoad) return;
    preloadAround(currentPage);
  }, [pdf, currentPage, initialLoad, preloadAround]);

  const commitFlip = useCallback(() => {
    const next = pendingPageRef.current;
    if (next === null) return;
    setCurrentPage(next);
    setFlipDir(null);
    setIsAnimating(false);
    pendingPageRef.current = null;
    if (onPageChange) onPageChange(next);
  }, [onPageChange]);

  useEffect(() => {
    const el = flipPageRef.current;
    if (!el || !flipDir) return;

    const handler = (e) => {
      if (e.target === el) {
        commitFlip();
      }
    };

    el.addEventListener("animationend", handler);
    return () => el.removeEventListener("animationend", handler);
  }, [flipDir, commitFlip]);

  const goTo = useCallback(
    (dir) => {
      if (isAnimating) return;
      const next = dir === "next" ? currentPage + 1 : currentPage - 1;
      if (next < 0 || next >= totalPages) return;

      // Ensure the target page is rendering
      if (!pageCacheRef.current.has(next)) {
        renderPage(next + 1);
      }

      pendingPageRef.current = next;
      setFlipDir(dir);
      setIsAnimating(true);
    },
    [currentPage, totalPages, isAnimating, renderPage]
  );

  const goToPrev = useCallback(() => goTo("prev"), [goTo]);
  const goToNext = useCallback(() => goTo("next"), [goTo]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "ArrowLeft") goToPrev();
      else if (e.key === "ArrowRight") goToNext();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goToPrev, goToNext]);

  if (initialLoad && !loadError) {
    return (
      <div className="loading-container loading-container--fullpage">
        <div className="loading-spinner" />
        <p className="loading-text">Loading Magazine...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="error-container">
        <p>Could not load magazine.</p>
        <code style={{marginTop: 8, fontSize: '0.7rem', color: '#ff8080'}}>{loadError}</code>
      </div>
    );
  }

  if (totalPages === 0 && !initialLoad) {
    return (
      <div className="error-container">
        <p>Place a PDF in <code>public/magazines/magazine.pdf</code></p>
      </div>
    );
  }

  const incomingPage =
    flipDir === "next"
      ? currentPage + 1
      : flipDir === "prev"
      ? currentPage - 1
      : null;

  const renderPageContent = (pageIndex) => {
    const cached = pageCacheRef.current.get(pageIndex);
    if (cached) {
      return <img src={cached} alt={`Page ${pageIndex + 1}`} draggable={false} />;
    }
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
      </div>
    );
  };

  return (
    <div className="magazine-container">
      <div className="flipbook-wrapper">
        {!isMobile && (
          <button
            className="nav-arrow"
            onClick={goToPrev}
            disabled={isFirst || isAnimating}
            aria-label="Previous page"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        )}

        <div
          className={`viewer-stage viewer-stage--${activeSeason || "winter"}`}
          style={{
            width: dimensions.width,
            height: dimensions.height,
          }}
        >
          {isMobile && (
            <>
              <div
                className="tap-zone tap-zone--left"
                onClick={goToPrev}
                aria-label="Previous page"
              />
              <div
                className="tap-zone tap-zone--right"
                onClick={goToNext}
                aria-label="Next page"
              />
            </>
          )}
          <div
            ref={flipDir === "next" ? flipPageRef : null}
            className={`viewer-page ${
              flipDir === "next"
                ? "flip-out-left"
                : flipDir === "prev"
                ? "flip-out-right"
                : ""
            }`}
          >
            {renderPageContent(currentPage)}
          </div>

          {incomingPage !== null &&
            incomingPage >= 0 &&
            incomingPage < totalPages && (
              <div
                ref={flipDir === "prev" ? flipPageRef : null}
                className={`viewer-page ${
                  flipDir === "next" ? "flip-in-right" : "flip-in-left"
                }`}
              >
                {renderPageContent(incomingPage)}
              </div>
            )}
        </div>

        {!isMobile && (
          <button
            className="nav-arrow"
            onClick={goToNext}
            disabled={isLast || isAnimating}
            aria-label="Next page"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

export default MagazineViewer;
