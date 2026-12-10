"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ShieldAlert,
  LayoutDashboard,
  Bookmark,
  BookOpen,
  FolderTree,
  Users,
  Settings,
  Compass,
  Download,
  User,
  Sparkles,
  Shield,
  Network,
  ArrowUpRight,
  FolderKanban,
  PenTool,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import type { AppRole } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PrecisionCenteredLoader } from "@/components/shared/precision-loader";
import { CatalogIntelligenceModal } from "@/components/admin/catalog-intelligence-modal";

interface RoleLayoutProps {
  allow: AppRole;
  children: ReactNode;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

export function RoleLayout({
  allow,
  children,
  activeTab: controlledActiveTab,
  onTabChange,
}: RoleLayoutProps) {
  const { user, profile, role, loading, isSuspended } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = controlledActiveTab || searchParams.get("tab") || "overview";

  // Allow preview inspection mode with ?preview=true query parameter
  const isPreview =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("preview") === "true";

  useEffect(() => {
    if (loading || isPreview) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (allow === "admin" && role !== "admin") {
      router.replace("/dashboard");
    }
  }, [user, role, loading, allow, router, isPreview]);

  if (!isPreview && (loading || !user || (allow === "admin" && role !== "admin"))) {
    return <PrecisionCenteredLoader label="Verifying scholar permissions..." />;
  }

  // Suspended Account Screen
  if (isSuspended && role !== "admin") {
    return (
      <div className="flex-1 flex w-full flex-col items-center justify-center my-auto min-h-[calc(100vh-14rem)] text-center px-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive mb-4">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Reader Account Suspended
        </h2>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Your LibraCore reader access has been suspended by an administrator. Please reach out to library administration to review your status.
        </p>
      </div>
    );
  }

  const isUserDashboard = allow === "user";

  const userWorkspaceTabs = [
    { id: "overview", label: "Dashboard", icon: LayoutDashboard },
    { id: "saved", label: "Saved Resources", icon: Bookmark },
    { id: "collections", label: "Collections", icon: FolderKanban },
    { id: "notebooks", label: "Research Notebooks", icon: PenTool },
    { id: "history", label: "My Downloads", icon: Download },
    { id: "profile", label: "Scholar Profile", icon: User },
  ];

  return (
    <div className="flex min-h-[calc(100vh-5rem)] w-full flex-col lg:flex-row items-start gap-6 xl:gap-8 pt-0 pb-8">
      {/* Role Sidebar Column */}
      <div className="w-full lg:w-72 xl:w-80 2xl:w-[340px] shrink-0">
        <aside className="w-full lg:w-72 xl:w-80 2xl:w-[340px] flex flex-col rounded-2xl border border-border/70 bg-card p-4 shadow-2xs space-y-4 lg:sticky lg:top-20 z-20 max-h-[calc(100vh-6rem)] overflow-y-auto scrollbar-none">
          <div className="space-y-3.5">
          {/* Header Title */}
          <div className="border-b border-border/60 pb-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {isUserDashboard ? "Navigation" : "Library Hub"}
            </p>
            <h2 className="text-sm font-semibold text-foreground/95 mt-0.5 tracking-tight">
              {isUserDashboard ? "Research Workspace" : "Admin Control Panel"}
            </h2>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-row lg:flex-col gap-0.5 text-xs sm:text-sm overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            {isUserDashboard ? (
              userWorkspaceTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = currentTab === tab.id;

                if (onTabChange) {
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => onTabChange(tab.id)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl px-3 h-9 font-medium transition-colors duration-150 shrink-0 whitespace-nowrap text-xs text-left cursor-pointer w-auto lg:w-full border",
                        isActive
                          ? "bg-secondary text-foreground border-border/80 shadow-2xs"
                          : "text-muted-foreground border-transparent hover:bg-secondary/60 hover:text-foreground"
                      )}
                    >
                      <Icon className={cn("h-4 w-4 shrink-0 transition-colors", isActive ? "text-primary" : "text-muted-foreground")} />
                      <span>{tab.label}</span>
                    </button>
                  );
                }

                return (
                  <Link
                    key={tab.id}
                    href={tab.id === "overview" ? "/dashboard" : `/dashboard?tab=${tab.id}`}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl px-3 h-9 font-medium transition-colors duration-150 shrink-0 whitespace-nowrap text-xs border",
                      isActive
                        ? "bg-secondary text-foreground border-border/80 shadow-2xs"
                        : "text-muted-foreground border-transparent hover:bg-secondary/60 hover:text-foreground"
                    )}
                  >
                    <Icon className={cn("h-4 w-4 shrink-0 transition-colors", isActive ? "text-primary" : "text-muted-foreground")} />
                    <span>{tab.label}</span>
                  </Link>
                );
              })
            ) : (
              <>
                <Link
                  href="/admin"
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 h-9 font-medium transition-colors duration-150 shrink-0 whitespace-nowrap text-xs border",
                    pathname === "/admin" && (!searchParams.get("tab") || currentTab === "overview")
                      ? "bg-secondary text-foreground border-border/70 shadow-2xs"
                      : "text-muted-foreground border-transparent hover:bg-secondary/60 hover:text-foreground"
                  )}
                >
                  <LayoutDashboard className="h-4 w-4 shrink-0" />
                  <span>Dashboard</span>
                </Link>

                <Link
                  href="/admin?tab=books"
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 h-9 font-medium transition-colors duration-150 shrink-0 whitespace-nowrap text-xs border",
                    currentTab === "books"
                      ? "bg-secondary text-foreground border-border/70 shadow-2xs"
                      : "text-muted-foreground border-transparent hover:bg-secondary/60 hover:text-foreground"
                  )}
                >
                  <BookOpen className="h-4 w-4 shrink-0" />
                  <span>Books</span>
                </Link>

                <Link
                  href="/admin?tab=categories"
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 h-9 font-medium transition-colors duration-150 shrink-0 whitespace-nowrap text-xs border",
                    currentTab === "categories"
                      ? "bg-secondary text-foreground border-border/70 shadow-2xs"
                      : "text-muted-foreground border-transparent hover:bg-secondary/60 hover:text-foreground"
                  )}
                >
                  <FolderTree className="h-4 w-4 shrink-0" />
                  <span>Categories</span>
                </Link>

                <Link
                  href="/admin?tab=users"
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 h-9 font-medium transition-colors duration-150 shrink-0 whitespace-nowrap text-xs border",
                    currentTab === "users"
                      ? "bg-secondary text-foreground border-border/70 shadow-2xs"
                      : "text-muted-foreground border-transparent hover:bg-secondary/60 hover:text-foreground"
                  )}
                >
                  <Users className="h-4 w-4 shrink-0" />
                  <span>Users</span>
                </Link>

                <Link
                  href="/admin?tab=settings"
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 h-9 font-medium transition-colors duration-150 shrink-0 whitespace-nowrap text-xs border",
                    currentTab === "settings"
                      ? "bg-secondary text-foreground border-border/70 shadow-2xs"
                      : "text-muted-foreground border-transparent hover:bg-secondary/60 hover:text-foreground"
                  )}
                >
                  <Settings className="h-4 w-4 shrink-0" />
                  <span>Settings</span>
                </Link>
              </>
            )}
          </nav>

          {/* External Repository Discovery */}
          {isUserDashboard && (
            <div className="hidden lg:block space-y-1.5 pt-2.5 border-t border-border/70">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-1">
                Repository Discovery
              </p>
              <div className="space-y-0.5 text-xs">
                <Link
                  href="/"
                  className="flex items-center justify-between px-2.5 py-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors group"
                >
                  <span className="flex items-center gap-2">
                    <Compass className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                    <span>Browse Catalog</span>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
                <Link
                  href="/catalog/graph"
                  className="flex items-center justify-between px-2.5 py-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors group"
                >
                  <span className="flex items-center gap-2">
                    <Network className="h-3.5 w-3.5 text-indigo-400 group-hover:text-indigo-500 transition-colors" />
                    <span>Citation Graph</span>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-indigo-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Feature Widget (Mockup Image 3 & Image 4) */}
        <div className="hidden lg:block pt-3 border-t border-border/70">
          {isUserDashboard ? (
            <div className="rounded-xl border border-border/70 bg-secondary/35 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-foreground font-semibold text-xs tracking-tight">
                  <Shield className="h-3.5 w-3.5 text-primary" />
                  <span>Institutional Tier</span>
                </div>
                <span className="text-[10px] font-medium px-2 py-0.2 rounded-full bg-primary/10 text-primary border border-primary/20 truncate max-w-[120px]">
                  {profile?.institution ? `${profile.institution.split(" ")[0]} Scholar` : "Verified Scholar"}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Unlimited full-text indexing &amp; high-speed archival bandwidth.
              </p>
              <div className="space-y-1.5 pt-1 border-t border-border/50">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="text-muted-foreground">Archival status</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">Verified Active</span>
                </div>
                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: "100%" }} />
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-primary/10 via-background to-secondary p-2.5 space-y-1.5">
              <div className="flex items-center gap-2 text-primary font-semibold text-xs">
                <Sparkles className="h-3.5 w-3.5" /> LibraCore AI Engine
              </div>
              <p className="text-[10.5px] text-muted-foreground leading-normal">
                Automate metadata indexing and generate scholarly reports instantly.
              </p>
              <Button
                size="sm"
                className="w-full text-xs font-semibold bg-primary text-primary-foreground gap-1.5 shadow-xs h-8"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent("open-libracore-ai-report"));
                  window.dispatchEvent(new CustomEvent("open-libris-ai-report"));
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Generate AI Report
              </Button>
            </div>
          )}
        </div>
      </aside>
      </div>

      {/* Main Workspace Area (Expands fluidly across desktop) */}
      <section className="flex-1 min-w-0 w-full">
        {children}
      </section>

      {/* Admin Gemini AI Catalog Intelligence Modal */}
      {!isUserDashboard && <CatalogIntelligenceModal />}
    </div>
  );
}
