import { TOTAL_PAGES } from "../seasonConfig";
import React, { useState, useRef, useCallback, useEffect } from "react";
import * as pdfjs from "pdfjs-dist";

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

function MagazineViewer({ pdfUrl, onPageChange, activeSeason }) {
  const [pdf, setPdf] = useState(null);
  const [pages, setPages] = useState([]);
  const [pagesLoading, setPagesLoading] = useState({});
  const [currentPage, setCurrentPage] = useState(0);
  const [flipDir, setFlipDir] = useState(null); // 'next' | 'prev' | null
  const [isAnimating, setIsAnimating] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 400, height: 566 });
  const [initialLoad, setInitialLoad] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const dimensionsRef = useRef(dimensions);
  const flipPageRef = useRef(null);
  const pendingPageRef = useRef(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  const totalPages = TOTAL_PAGES;
  const isFirst = currentPage === 0;
  const isLast = totalPages > 0 && currentPage >= totalPages - 1;

  const CHUNK_SIZE = 15;

  // Keep dimensionsRef in sync
  useEffect(() => {
    dimensionsRef.current = dimensions;
  }, [dimensions]);

  // Single page: fill as much of the screen as possible
  useEffect(() => {
    function updateDimensions() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mobile = vw < 768;
      setIsMobile(mobile);

      const availableHeight = mobile ? vh - 60 : vh - 100;
      const availableWidth = mobile ? vw - 24 : vw - 160;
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

  // Get the PDF document object
  useEffect(() => {
    if (!pdfUrl) return;
    pdfjs.getDocument(pdfUrl).promise.then(setPdf).catch(err => {
      console.error("Failed to get PDF document:", err);
      setLoadError(err.message || String(err));
    });
  }, [pdfUrl]);

  const renderPage = useCallback(async (pageNumber) => {
    if (!pdf || pageNumber < 1 || pageNumber > totalPages) return null;
    if (pages[pageNumber - 1]) return pages[pageNumber - 1]; // Already rendered

    setPagesLoading(prev => ({ ...prev, [pageNumber - 1]: true }));

    try {
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      const scale = (dimensionsRef.current.width * 2) / viewport.width;
      const scaledViewport = page.getViewport({ scale });

      const canvas = document.createElement("canvas");
      canvas.width = scaledViewport.width;
      canvas.height = scaledViewport.height;
      const ctx = canvas.getContext("2d");

      await page.render({ canvasContext: ctx, viewport: scaledViewport }).promise;
      const dataUrl = canvas.toDataURL("image/jpeg", 0.92);

      setPages(prev => {
        const newPages = [...prev];
        newPages[pageNumber - 1] = dataUrl;
        return newPages;
      });
      return dataUrl;
    } catch (err) {
      console.error(`Failed to render page ${pageNumber}:`, err);
      return null;
    } finally {
      setPagesLoading(prev => ({ ...prev, [pageNumber - 1]: false }));
    }
  }, [pdf, pages, totalPages]);


  // Load chunks of pages
  useEffect(() => {
    if (!pdf) return;

    // Initialize pages array
    if (pages.length === 0) {
      setPages(Array(totalPages).fill(null));
    }

    const loadChunk = async (startPage) => {
      const endPage = Math.min(startPage + CHUNK_SIZE - 1, totalPages);
      const pagesToLoad = [];
      for (let i = startPage; i <= endPage; i++) {
        if (!pages[i - 1] && !pagesLoading[i - 1]) {
          pagesToLoad.push(renderPage(i));
        }
      }
      if (pagesToLoad.length > 0) {
        await Promise.all(pagesToLoad);
      }
    };

    // Initial load
    if (initialLoad) {
      loadChunk(1).then(() => setInitialLoad(false));
    }

    // Preload next chunk when user gets close to the end of the current one
    const preloadThreshold = 5;
    const currentChunkEnd = Math.ceil((currentPage + 1) / CHUNK_SIZE) * CHUNK_SIZE;
    if (currentPage + preloadThreshold >= currentChunkEnd && currentChunkEnd < totalPages) {
      loadChunk(currentChunkEnd + 1);
    }

  }, [pdf, currentPage, pages, totalPages, initialLoad, renderPage, pagesLoading]);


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

      // If the target page isn't loaded yet, load it
      if (!pages[next]) {
        renderPage(next + 1);
      }

      pendingPageRef.current = next;
      setFlipDir(dir);
      setIsAnimating(true);
    },
    [currentPage, totalPages, isAnimating, pages, renderPage]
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

  // Determine which page index is incoming during a flip
  const incomingPage =
    flipDir === "next"
      ? currentPage + 1
      : flipDir === "prev"
      ? currentPage - 1
      : null;

  const renderPageContent = (pageIndex) => {
    if (pagesLoading[pageIndex]) {
      return (
        <div className="loading-container">
          <div className="loading-spinner" />
        </div>
      );
    }
    if (pages[pageIndex]) {
      return <img src={pages[pageIndex]} alt={`Page ${pageIndex + 1}`} draggable={false} />;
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

        {/* Custom single-page viewer with 3D flip animation */}
        <div
          className={`viewer-stage viewer-stage--${activeSeason || "winter"}`}
          style={{
            width: dimensions.width,
            height: dimensions.height,
          }}
        >
          {/* Mobile tap zones */}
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
            {renderPageContent(currentPage)}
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
