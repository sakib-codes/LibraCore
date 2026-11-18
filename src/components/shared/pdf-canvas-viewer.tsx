"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import * as pdfjsLib from "pdfjs-dist";
import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from "pdfjs-dist";
import { motion, AnimatePresence } from "framer-motion";
import {
  Loader2,
  RotateCw,
  Columns,
  Scroll,
  AlertCircle,
  BookOpen,
  LayoutGrid,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PrecisionCenteredLoader } from "@/components/shared/precision-loader";

// Configure PDF.js worker
if (typeof window !== "undefined" && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
}

interface PdfCanvasViewerProps {
  fileUrl: string;
  currentPage: number;
  zoomLevel: number;
  paperTheme?: "paper" | "parchment" | "midnight";
  pageDirection?: number;
  onPageChange?: (page: number) => void;
  onTotalPagesLoaded?: (totalPages: number) => void;
  onSwitchToManuscript?: () => void;
}

interface SingleCanvasPageProps {
  doc: PDFDocumentProxy;
  pageNumber: number;
  zoomLevel: number;
  rotation: number;
  paperTheme: "paper" | "parchment" | "midnight";
  onRenderStateChange?: (rendering: boolean) => void;
}

function SingleCanvasPage({
  doc,
  pageNumber,
  zoomLevel,
  rotation,
  paperTheme,
  onRenderStateChange,
}: SingleCanvasPageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let isCancelled = false;
    let renderTask: RenderTask | null = null;

    async function render() {
      if (!canvasRef.current) return;
      onRenderStateChange?.(true);

      try {
        const page: PDFPageProxy = await doc.getPage(pageNumber);
        if (isCancelled || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const context = canvas.getContext("2d", { alpha: false });
        if (!context) return;

        const baseScale = (zoomLevel / 100) * 1.35;
        const viewport = page.getViewport({ scale: baseScale, rotation });
        const pixelRatio = window.devicePixelRatio || 1;

        canvas.width = Math.floor(viewport.width * pixelRatio);
        canvas.height = Math.floor(viewport.height * pixelRatio);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        context.save();
        context.scale(pixelRatio, pixelRatio);

        context.fillStyle = paperTheme === "midnight" ? "#090D16" : "#ffffff";
        context.fillRect(0, 0, viewport.width, viewport.height);

        renderTask = page.render({
          canvasContext: context,
          viewport: viewport,
        });

        await renderTask.promise;
        context.restore();
      } catch (err: any) {
        if (err?.name !== "RenderingCancelledException") {
          console.error("[PDF Render Page Error]:", err);
        }
      } finally {
        if (!isCancelled) {
          onRenderStateChange?.(false);
        }
      }
    }

    render();

    return () => {
      isCancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // ignore cancel exception
        }
      }
    };
  }, [doc, pageNumber, zoomLevel, rotation, paperTheme, onRenderStateChange]);

  return <canvas ref={canvasRef} className="block max-w-full" />;
}

export function PdfCanvasViewer({
  fileUrl,
  currentPage,
  zoomLevel,
  paperTheme = "paper",
  pageDirection,
  onPageChange,
  onTotalPagesLoaded,
  onSwitchToManuscript,
}: PdfCanvasViewerProps) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [rendering, setRendering] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"single" | "continuous">("single");
  const [showThumbnails, setShowThumbnails] = useState<boolean>(false);
  const [rotation, setRotation] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement | null>(null);

  // Direction tracking for 3D page flip
  const prevPageRef = useRef(currentPage);
  const internalDirection = currentPage >= prevPageRef.current ? 1 : -1;
  const effectiveDirection = pageDirection !== undefined ? pageDirection : internalDirection;

  useEffect(() => {
    prevPageRef.current = currentPage;
  }, [currentPage]);

  // Derive usable URL (proxy remote URLs to bypass CORS)
  const resolvedPdfUrl = useCallback(() => {
    if (!fileUrl) return null;
    if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://")) {
      return `/api/pdf/proxy?url=${encodeURIComponent(fileUrl)}`;
    }
    return fileUrl;
  }, [fileUrl]);

  // Load PDF Document
  useEffect(() => {
    let isCancelled = false;
    setLoading(true);
    setLoadError(null);

    const targetUrl = resolvedPdfUrl();
    if (!targetUrl) {
      setLoadError("No binary PDF file attached for this monograph. The Typeset Manuscript and Structured Markdown views remain accessible.");
      setLoading(false);
      return;
    }

    const loadingTask = pdfjsLib.getDocument({
      url: targetUrl,
      withCredentials: false,
    });

    loadingTask.promise
      .then((loadedDoc) => {
        if (isCancelled) return;
        setDoc(loadedDoc);
        setNumPages(loadedDoc.numPages);
        if (onTotalPagesLoaded) {
          onTotalPagesLoaded(loadedDoc.numPages);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (isCancelled) return;
        console.warn("[PDF.js Primary Load Warning]:", err);
        setLoadError(
          "Unable to stream binary PDF file directly. You can inspect the manuscript via Typeset Manuscript or Structured Markdown."
        );
        setLoading(false);
      });

    return () => {
      isCancelled = true;
      loadingTask.destroy();
    };
  }, [resolvedPdfUrl, onTotalPagesLoaded]);

  // Continuous View Page Renderer Subcomponent
  const ContinuousPageItem = ({
    pageIndex,
    docProxy,
  }: {
    pageIndex: number;
    docProxy: PDFDocumentProxy;
  }) => {
    const itemCanvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
      let isSubCancelled = false;
      let subRenderTask: RenderTask | null = null;

      docProxy.getPage(pageIndex).then((p) => {
        if (isSubCancelled || !itemCanvasRef.current) return;
        const canvas = itemCanvasRef.current;
        const ctx = canvas.getContext("2d", { alpha: false });
        if (!ctx) return;

        const baseScale = (zoomLevel / 100) * 1.35;
        const vp = p.getViewport({ scale: baseScale, rotation });
        const pixelRatio = window.devicePixelRatio || 1;

        canvas.width = Math.floor(vp.width * pixelRatio);
        canvas.height = Math.floor(vp.height * pixelRatio);
        canvas.style.width = `${Math.floor(vp.width)}px`;
        canvas.style.height = `${Math.floor(vp.height)}px`;

        ctx.save();
        ctx.scale(pixelRatio, pixelRatio);
        ctx.fillStyle = paperTheme === "midnight" ? "#121620" : "#ffffff";
        ctx.fillRect(0, 0, vp.width, vp.height);

        subRenderTask = p.render({ canvasContext: ctx, viewport: vp });
        subRenderTask.promise
          .then(() => ctx.restore())
          .catch((e) => {
            if (e?.name !== "RenderingCancelledException") {
              console.warn("Sub page render warning:", e);
            }
          });
      });

      return () => {
        isSubCancelled = true;
        if (subRenderTask) {
          try {
            subRenderTask.cancel();
          } catch {
            // ignore
          }
        }
      };
    }, [pageIndex, docProxy]);

    return (
      <div className="flex flex-col items-center my-4 relative group">
        <div className="mb-2 text-[10px] font-mono uppercase text-muted-foreground tracking-wider">
          Page {pageIndex} of {numPages}
        </div>
        <div
          className={`rounded-xl overflow-hidden shadow-md border transition-all ${
            paperTheme === "parchment"
              ? "border-amber-200/50 shadow-amber-900/5"
              : paperTheme === "midnight"
              ? "border-[#222A3A] shadow-2xl"
              : "border-border/80 shadow-black/5"
          }`}
          style={
            paperTheme === "midnight"
              ? { filter: "invert(0.9) hue-rotate(180deg) brightness(0.95)" }
              : undefined
          }
        >
          <canvas ref={itemCanvasRef} className="block max-w-full" />
        </div>
      </div>
    );
  };

  // Thumbnail Navigation Generator
  const thumbnails = Array.from({ length: numPages || 0 }, (_, i) => i + 1);

  if (loading) {
    return (
      <PrecisionCenteredLoader
        label="Streaming Binary PDF Data..."
        className="min-h-[460px] py-12"
        size="lg"
      />
    );
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center p-8 space-y-4 min-h-[440px] text-center max-w-md mx-auto">
        <div className="p-3 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
          <AlertCircle className="h-8 w-8" />
        </div>
        <div className="space-y-1">
          <h3 className="font-bold text-foreground text-base">Binary PDF Unavailable</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">{loadError}</p>
        </div>
        {onSwitchToManuscript && (
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={onSwitchToManuscript}
            className="gap-2 text-xs font-semibold"
          >
            <BookOpen className="h-4 w-4" />
            Switch to Typeset Manuscript
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="relative flex flex-col w-full h-full">
      {/* Canvas Streamer Sub-Toolbar */}
      <div className="flex flex-wrap items-center justify-between border-b border-border/70 bg-card/70 px-3 sm:px-4 py-2 gap-2 text-xs">
        {/* Left: View Mode Toggle & Thumbnail Sidebar Toggle */}
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant={showThumbnails ? "secondary" : "outline"}
            size="sm"
            onClick={() => setShowThumbnails(!showThumbnails)}
            className="h-7 px-2.5 text-xs gap-1.5 font-medium"
            title="Toggle Page Navigation Drawer"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Thumbnails</span>
            <Badge variant="outline" className="text-[10px] h-4 px-1 py-0 font-mono">
              {numPages}
            </Badge>
          </Button>

          <div className="flex items-center rounded-lg border border-border/70 bg-muted/40 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode("single")}
              className={`flex items-center gap-1 px-2 py-0.5 rounded-md transition-all ${
                viewMode === "single"
                  ? "bg-card text-foreground font-semibold shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Single Page Mode"
            >
              <Columns className="h-3 w-3" />
              <span>Single</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("continuous")}
              className={`flex items-center gap-1 px-2 py-0.5 rounded-md transition-all ${
                viewMode === "continuous"
                  ? "bg-card text-foreground font-semibold shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Continuous Scroll Stream"
            >
              <Scroll className="h-3 w-3" />
              <span>Scroll</span>
            </button>
          </div>
        </div>

        {/* Right: Rotation & Rendering Status */}
        <div className="flex items-center gap-1.5">
          {rendering && (
            <div className="flex items-center gap-1 text-[11px] font-mono text-muted-foreground mr-1">
              <Loader2 className="h-3 w-3 animate-spin text-primary" />
              <span className="hidden sm:inline">Rendering canvas...</span>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-7 w-7 rounded-md"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            title="Rotate 90 degrees clockwise"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </Button>

          <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-mono py-0.5 px-2">
            Canvas Streamer Active
          </Badge>
        </div>
      </div>

      {/* Main Content Area: Left Thumbnail Drawer + Canvas Center */}
      <div className="flex flex-1 w-full overflow-hidden relative min-h-[500px]">
        {/* Collapsible Left Thumbnail Jump Drawer */}
        {showThumbnails && (
          <aside className="w-36 sm:w-44 border-r border-border/70 bg-card/50 overflow-y-auto p-2 space-y-2 shrink-0 animate-in slide-in-from-left-2 duration-200 max-h-[700px]">
            <div className="text-[10px] font-mono font-bold uppercase text-muted-foreground px-1 pb-1 border-b border-border/50">
              Pages ({numPages})
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {thumbnails.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    if (onPageChange) onPageChange(p);
                  }}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-mono transition-all text-left ${
                    currentPage === p
                      ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                      : "hover:bg-muted/60 text-muted-foreground hover:text-foreground border border-border/40"
                  }`}
                >
                  <span>Page {p}</span>
                  {currentPage === p && <span className="text-[10px]">●</span>}
                </button>
              ))}
            </div>
          </aside>
        )}

        {/* Canvas Display Viewport */}
        <div
          ref={containerRef}
          className="flex-1 overflow-auto p-4 sm:p-8 flex items-center justify-center bg-muted/20"
        >
          {viewMode === "single" ? (
            /* Single Page View with 3D Book Page-Flip */
            <div
              style={{ perspective: 1200 }}
              className="flex flex-col items-center justify-center transition-all py-2 w-full"
            >
              <AnimatePresence mode="wait" custom={effectiveDirection}>
                <motion.div
                  key={currentPage}
                  custom={effectiveDirection}
                  initial={{
                    opacity: 0,
                    rotateY: effectiveDirection > 0 ? 20 : -20,
                    transformOrigin: effectiveDirection > 0 ? "left center" : "right center",
                  }}
                  animate={{
                    opacity: 1,
                    rotateY: 0,
                    transition: {
                      type: "spring",
                      stiffness: 280,
                      damping: 26,
                    },
                  }}
                  exit={{
                    opacity: 0,
                    rotateY: effectiveDirection > 0 ? -20 : 20,
                    transformOrigin: effectiveDirection > 0 ? "left center" : "right center",
                    transition: { duration: 0.16 },
                  }}
                  className={`rounded-2xl overflow-hidden shadow-xl border transition-colors duration-200 transform-gpu relative ${
                    paperTheme === "parchment"
                      ? "border-amber-200/50 shadow-amber-900/10"
                      : paperTheme === "midnight"
                      ? "border-[#222A3A] shadow-2xl"
                      : "border-border/80 shadow-black/10"
                  }`}
                  style={{
                    transformStyle: "preserve-3d",
                    ...(paperTheme === "midnight"
                      ? { filter: "invert(0.9) hue-rotate(180deg) brightness(0.95)" }
                      : {}),
                  }}
                >
                  {/* Subtle Book Spine crease on active reading canvas */}
                  <div className="absolute left-0 inset-y-0 w-3 bg-gradient-to-r from-black/15 via-black/5 to-transparent pointer-events-none z-10" />
                  <div className="absolute right-0 inset-y-0 w-2 bg-gradient-to-l from-black/10 to-transparent pointer-events-none z-10" />

                  {doc && (
                    <SingleCanvasPage
                      doc={doc}
                      pageNumber={currentPage}
                      zoomLevel={zoomLevel}
                      rotation={rotation}
                      paperTheme={paperTheme}
                      onRenderStateChange={setRendering}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          ) : (
            /* Continuous Vertical Stream */
            <div className="flex flex-col items-center w-full py-4 space-y-6">
              {doc &&
                thumbnails.map((p) => (
                  <ContinuousPageItem key={p} pageIndex={p} docProxy={doc} />
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
