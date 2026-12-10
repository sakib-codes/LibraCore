import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "./types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

/**
 * Session refresh and role-based route guard middleware.
 * Runs on Edge runtime (Cloudflare Workers / Pages & Next.js).
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // IMPORTANT: Do not run code between createServerClient and
  // supabase.auth.getUser().
  let activeUser = null;
  let activeRole: string | null = null;

  try {
    const { data: { user } } = await supabase.auth.getUser();
    activeUser = user;
  } catch {}

  // Fallback to libris_session cookie for instant demo and resilient auth
  if (!activeUser) {
    const rawCookie = request.cookies.get("libris_session")?.value;
    if (rawCookie) {
      let str = rawCookie;
      for (let i = 0; i < 5; i++) {
        try {
          const parsed = JSON.parse(str);
          if (parsed && typeof parsed === "object" && (parsed.userId || parsed.id)) {
            activeUser = { id: parsed.userId || parsed.id, email: parsed.email } as any;
            activeRole = parsed.role || "user";
            break;
          }
          if (typeof parsed === "string") {
            str = parsed;
            continue;
          }
        } catch {
          try {
            const decoded = decodeURIComponent(str);
            if (decoded === str) break;
            str = decoded;
          } catch {
            break;
          }
        }
      }
    }
  }

  const pathname = request.nextUrl.pathname;

  // Skip redirect logic during build-time static page generation or preview mode
  if (
    process.env.NEXT_PHASE === "phase-production-build" ||
    request.headers.has("x-prerender-revalidate") ||
    pathname.startsWith("/_not-found") ||
    request.nextUrl.searchParams.get("preview") === "true"
  ) {
    return supabaseResponse;
  }

  // Canonicalize mistaken or legacy auth URLs to their canonical App Router routes
  if (pathname === "/auth/login" || pathname === "/auth/login/") {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }
  if (pathname === "/auth/register" || pathname === "/auth/register/") {
    const url = request.nextUrl.clone();
    url.pathname = "/register";
    return NextResponse.redirect(url);
  }
  if (pathname === "/auth/reset-password" || pathname === "/auth/reset-password/") {
    const url = request.nextUrl.clone();
    url.pathname = "/reset-password";
    return NextResponse.redirect(url);
  }

  // Allow auth callbacks and API routes to pass through untouched
  if (pathname.startsWith("/auth/") || pathname.startsWith("/api/")) {
    return supabaseResponse;
  }

  // Redirect authenticated users away from /login and /register
  if (pathname === "/login" || pathname === "/register") {
    if (activeUser) {
      const url = request.nextUrl.clone();
      url.pathname = activeRole === "admin" ? "/admin" : "/";
      return NextResponse.redirect(url);
    }
    return supabaseResponse;
  }

  // Public routes: /reset-password is accessible without signing in
  if (pathname === "/reset-password") {
    return supabaseResponse;
  }

  // Canonicalize /landing to / so the index route (/) is always the landing page for guests
  if (pathname === "/landing") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  // Root URL (/) is accessible to both guests and members:
  // - If unauthenticated: src/app/page.tsx renders the Landing Page
  // - If authenticated: src/app/page.tsx renders the Catalog Explorer ("this screen")
  if (pathname === "/") {
    return supabaseResponse;
  }

  // Protect all internal academic repository routes:
  // /dashboard, /admin, /catalog, /books, /categories
  // If unauthenticated, redirect to the landing page at /
  const isProtectedPath =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/catalog") ||
    pathname.startsWith("/books") ||
    pathname.startsWith("/categories");

  if (isProtectedPath && !activeUser) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  // Protect /admin routes (requires 'admin' role)
  if (pathname.startsWith("/admin")) {
    if (activeRole === "admin") {
      return supabaseResponse;
    }

    // Check user_roles and profiles tables for 'admin' if role not determined from session
    if (activeUser && activeUser.id) {
      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", activeUser.id)
        .eq("role", "admin")
        .maybeSingle();

      let hasAdmin = !!roleData;
      if (!hasAdmin) {
        const { data: profData } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", activeUser.id)
          .eq("role", "admin")
          .maybeSingle();
        hasAdmin = !!profData;
      }

      if (!hasAdmin) {
        const url = request.nextUrl.clone();
        url.pathname = "/dashboard";
        return NextResponse.redirect(url);
      }
    }
  }

  return supabaseResponse;
}
