import React, { useState, useRef, useCallback, useEffect } from "react";
import * as pdfjs from "pdfjs-dist";

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

function MagazineViewer({ pdfUrl, onPageChange, activeSeason }) {
  const [pages, setPages] = useState([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [flipDir, setFlipDir] = useState(null); // 'next' | 'prev' | null
  const [isAnimating, setIsAnimating] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 400, height: 566 });
  const [isLoading, setIsLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadError, setLoadError] = useState(null);

  const dimensionsRef = useRef(dimensions);
  const flipPageRef = useRef(null);
  const pendingPageRef = useRef(null);

  const totalPages = pages.length;
  const isFirst = currentPage === 0;
  const isLast = totalPages > 0 && currentPage >= totalPages - 1;

  // Keep dimensionsRef in sync
  useEffect(() => {
    dimensionsRef.current = dimensions;
  }, [dimensions]);

  // Single page: fill as much of the screen as possible
  useEffect(() => {
    function updateDimensions() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw < 768;

      const availableHeight = isMobile ? vh - 60 : vh - 100;
      const availableWidth = isMobile ? vw - 24 : vw - 160;
      const ratio = 1.414; // A4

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

  // Pre-render all PDF pages to images
  useEffect(() => {
    let cancelled = false;

    async function renderPDF() {
      try {
        setIsLoading(true);
        const pdf = await pdfjs.getDocument(pdfUrl).promise;
        const numPages = pdf.numPages;
        const renderedPages = [];

        for (let i = 1; i <= numPages; i++) {
          if (cancelled) return;

          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 1 });

          const scale = (dimensionsRef.current.width * 2) / viewport.width;
          const scaledViewport = page.getViewport({ scale });

          const canvas = document.createElement("canvas");
          canvas.width = scaledViewport.width;
          canvas.height = scaledViewport.height;

          const ctx = canvas.getContext("2d");
          await page.render({
            canvasContext: ctx,
            viewport: scaledViewport,
          }).promise;

          renderedPages.push(canvas.toDataURL("image/jpeg", 0.92));
          setLoadProgress(Math.round((i / numPages) * 100));
        }

        if (!cancelled) {
          setPages(renderedPages);
          setIsLoading(false);
        }
      } catch (err) {
        console.error("Failed to render PDF:", err);
        if (!cancelled) {
          setLoadError(err.message || String(err));
          setIsLoading(false);
        }
      }
    }

    if (pdfUrl && dimensions.width > 0) {
      renderPDF();
    }

    return () => {
      cancelled = true;
    };
  }, [pdfUrl, dimensions.width]);

  const commitFlip = useCallback(() => {
    const next = pendingPageRef.current;
    if (next === null) return;
    setCurrentPage(next);
    setFlipDir(null);
    setIsAnimating(false);
    pendingPageRef.current = null;
    if (onPageChange) onPageChange(next);
  }, [onPageChange]);

  // Listen for animationend on the flipping page element
  useEffect(() => {
    const el = flipPageRef.current;
    if (!el || !flipDir) return;

    const handler = (e) => {
      // Only respond to our flip animations, not shadow animations on ::after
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

      pendingPageRef.current = next;
      setFlipDir(dir);
      setIsAnimating(true);
    },
    [currentPage, totalPages, isAnimating]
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

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
        <p className="loading-text">{loadProgress}%</p>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${loadProgress}%` }}
          />
        </div>
      </div>
    );
  }

  if (pages.length === 0) {
    return (
      <div className="error-container">
        <p>Place a PDF in <code>public/magazines/magazine.pdf</code></p>
        {loadError && <code style={{marginTop: 8, fontSize: '0.7rem', color: '#ff8080'}}>{loadError}</code>}
      </div>
    );
  }

  // Determine which page index is incoming during a flip
  const incomingPage =
    flipDir === "next"
      ? currentPage + 1
      : flipDir === "prev"
      ? currentPage - 1
      : null;

  return (
    <div className="magazine-container">
      <div className="flipbook-wrapper">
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

        {/* Custom single-page viewer with 3D flip animation */}
        <div
          className={`viewer-stage viewer-stage--${activeSeason || "winter"}`}
          style={{
            width: dimensions.width,
            height: dimensions.height,
          }}
        >
          {/* Current page (flips away during transition) */}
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
            <img
              src={pages[currentPage]}
              alt={`Page ${currentPage + 1}`}
              draggable={false}
            />
          </div>

          {/* Incoming page (flips in during transition) */}
          {incomingPage !== null &&
            incomingPage >= 0 &&
            incomingPage < totalPages && (
              <div
                ref={flipDir === "prev" ? flipPageRef : null}
                className={`viewer-page ${
                  flipDir === "next" ? "flip-in-right" : "flip-in-left"
                }`}
              >
                <img
                  src={pages[incomingPage]}
                  alt={`Page ${incomingPage + 1}`}
                  draggable={false}
                />
              </div>
            )}
        </div>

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
      </div>
    </div>
  );
}

export default MagazineViewer;
