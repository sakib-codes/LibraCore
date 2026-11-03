"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function InstitutionalFooter({
  className,
  isContainer = false,
}: {
  className?: string;
  isContainer?: boolean;
}) {
  return (
    <footer
      className={cn(
        "w-full border-t border-border/70 bg-card/60 backdrop-blur-sm text-xs text-muted-foreground",
        isContainer
          ? "py-6 mt-16"
          : "p-4 sm:p-5 rounded-2xl border border-border/80 shadow-2xs mt-8",
        className
      )}
    >
      <div
        className={cn(
          "flex flex-col",
          isContainer
            ? "mx-auto w-full max-w-[1720px] 2xl:max-w-[1840px] gap-5 px-4 sm:px-6 lg:px-8 xl:px-10"
            : "gap-4"
        )}
      >
        {/* Live Academic Repository Network Telemetry Tier */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-border/60 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="font-bold text-foreground tracking-tight">Institutional Repository Protocol</span>
            <span className="text-border">|</span>
            <span className="text-muted-foreground hidden md:inline">MIT • Oxford • Cambridge • Stanford Indexed Nodes</span>
          </div>
          <div className="flex items-center gap-3 text-muted-foreground font-mono text-[11px]">
            <Link
              href="/landing"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-sans font-medium text-primary hover:underline mr-1"
            >
              <Sparkles className="h-3 w-3" />
              <span>Platform Overview</span>
            </Link>
            <span>4,280,150 Digital Objects</span>
            <span>•</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">99.98% Protocol Uptime</span>
          </div>
        </div>

        {/* Attribution & Institutional Navigation */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-center md:text-left">
            <span className="font-bold text-foreground tracking-tight">LibraCore</span>
            <span className="text-border">|</span>
            <span className="font-medium">Academic Repository</span>
            <span className="hidden lg:inline ml-2 text-muted-foreground/80">
              © 2026 LibraCore Academic Repository. Open Knowledge Initiative. All rights reserved.
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs">
            <Link href="#" className="hover:text-foreground transition-colors">
              Terms of Access
            </Link>
            <Link href="#" className="hover:text-foreground transition-colors">
              Open Repository Protocol
            </Link>
            <Link href="#" className="hover:text-foreground transition-colors">
              Citation Index
            </Link>
            <Link href="#" className="hover:text-foreground transition-colors">
              Ethics &amp; Privacy
            </Link>
            <Link href="/admin" className="font-semibold text-primary hover:underline transition-colors">
              Librarian Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
