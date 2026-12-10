"use client";

import Link from "next/link";
import { BookOpen, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface InstitutionalFooterProps {
  className?: string;
  isContainer?: boolean;
}

export function InstitutionalFooter({
  className,
  isContainer = false,
}: InstitutionalFooterProps) {
  const handleOpenHelp = () => {
    window.dispatchEvent(new CustomEvent("open-libracore-help-dialog"));
  };

  return (
    <footer
      className={cn(
        "w-full border-t border-border/60 bg-background/80 backdrop-blur-md text-xs text-muted-foreground",
        isContainer
          ? "pt-8 pb-20 lg:py-8 mt-auto"
          : "p-4 sm:p-5 pb-20 lg:pb-5 rounded-2xl border border-border/70 bg-card/40 shadow-2xs mt-auto",
        className
      )}
    >
      <div
        className={cn(
          "flex flex-col lg:flex-row items-center justify-between gap-4",
          isContainer
            ? "mx-auto w-full max-w-[1880px] 2xl:max-w-[2048px] px-4 sm:px-6 lg:px-8 xl:px-10 lg:pr-48 xl:pr-52"
            : "w-full lg:pr-44 xl:pr-48"
        )}
      >
        {/* Brand Lockup, Status Badge & Copyright */}
        <div className="flex flex-col sm:flex-row items-center sm:items-baseline gap-2.5 sm:gap-3 text-center sm:text-left">
          <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-600 text-white shadow-2xs">
              <BookOpen className="h-3 w-3" />
            </div>
            <span className="font-semibold text-foreground tracking-tight whitespace-nowrap">
              LibraCore <span className="text-primary font-bold">AI</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium border border-emerald-500/20 text-[10px] whitespace-nowrap shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Operational
            </span>
            <span className="text-border hidden sm:inline">|</span>
            <span className="text-muted-foreground">
              © {new Date().getFullYear()} Open Knowledge Initiative. All rights reserved.
            </span>
          </div>
        </div>

        {/* Semantic Navigation Links */}
        <nav
          aria-label="Footer Navigation"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground"
        >
          <Link
            href="/"
            className="hover:text-foreground transition-colors"
          >
            Library Catalog
          </Link>
          <Link
            href="/catalog/graph"
            className="hover:text-foreground transition-colors"
          >
            Citation Graph
          </Link>
          <Link
            href="/dashboard"
            className="hover:text-foreground transition-colors"
          >
            Research Workspace
          </Link>
          <button
            type="button"
            onClick={handleOpenHelp}
            className="hover:text-foreground transition-colors cursor-pointer text-left"
          >
            Repository Protocol &amp; Help
          </button>
          <Link
            href="/admin"
            className="font-medium text-primary hover:underline transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="h-3 w-3" />
            <span>Admin Portal</span>
          </Link>
        </nav>
      </div>
    </footer>
  );
}
