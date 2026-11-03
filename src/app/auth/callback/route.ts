import { NextResponse } from "next/server";
import { createClient } from "@/integrations/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");

  // Determine redirect target (default to root catalog /)
  let next = searchParams.get("next") ?? "/";
  if (!next.startsWith("/") || next.startsWith("//")) {
    next = "/";
  }

  // Handle explicit OAuth errors from provider
  if (error || errorDescription) {
    const errorMsg =
      errorDescription || error || "Google authentication was cancelled or failed.";
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(errorMsg)}`
    );
  }

  if (code) {
    const supabase = await createClient();
    const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

    if (!exchangeError && data?.session?.user) {
      const user = data.session.user;
      const metadata = user.user_metadata || {};
      const rawFullName =
        metadata.full_name ||
        metadata.name ||
        [metadata.given_name, metadata.family_name].filter(Boolean).join(" ");
      const displayName =
        rawFullName?.trim() || user.email?.split("@")[0] || "Scholar";
      const avatarUrl =
        metadata.avatar_url || metadata.picture || null;

      let userRole = "user";

      // Synchronize profile and role in public tables
      try {
        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("id, role, full_name, avatar_url")
          .eq("id", user.id)
          .maybeSingle();

        if (existingProfile) {
          userRole = (existingProfile as any).role || "user";
          // Update avatar if previously empty and Google provides one
          if (avatarUrl && !(existingProfile as any).avatar_url) {
            await (supabase.from("profiles") as any)
              .update({ avatar_url: avatarUrl })
              .eq("id", user.id);
          }
        } else {
          // Create profile for new Google sign up
          await (supabase.from("profiles") as any).insert({
            id: user.id,
            name: displayName,
            full_name: displayName,
            email: user.email || "",
            avatar_url: avatarUrl,
            role: "user",
            is_suspended: false,
            academic_title: "Scholar / Researcher",
            institution: "Institute of Advanced Scientific Research",
            department: "Department of Computer Science & Mathematics",
            research_interests: [
              "Digital Libraries",
              "Information Retrieval",
              "Machine Learning",
            ],
          });

          await (supabase.from("user_roles") as any).insert({
            user_id: user.id,
            role: "user",
          });
        }
      } catch (profileErr) {
        console.error("Profile sync error in auth/callback:", profileErr);
      }

      // Determine proper origin for redirect (support Cloudflare reverse proxies)
      const forwardedHost = request.headers.get("x-forwarded-host");
      const isLocalEnv = process.env.NODE_ENV === "development";
      let targetOrigin = origin;
      if (!isLocalEnv && forwardedHost) {
        targetOrigin = `https://${forwardedHost}`;
      }

      const redirectUrl = `${targetOrigin}${next}`;
      const response = NextResponse.redirect(redirectUrl);

      // Persist session cookie so middleware and client have immediate credentials
      const sessionData = {
        userId: user.id,
        email: user.email || "",
        fullName: displayName,
        role: userRole,
        avatarUrl: avatarUrl || undefined,
      };

      response.cookies.set(
        "libris_session",
        encodeURIComponent(JSON.stringify(sessionData)),
        {
          path: "/",
          maxAge: 604800, // 7 days
          sameSite: "lax",
          secure: !isLocalEnv,
        }
      );

      return response;
    }

    if (exchangeError) {
      console.error("OAuth code exchange error:", exchangeError);
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent(
          exchangeError.message || "Unable to exchange Google authorization code"
        )}`
      );
    }
  }

  // Fallback for missing code
  return NextResponse.redirect(
    `${origin}/login?error=${encodeURIComponent(
      "Missing authorization code from Google"
    )}`
  );
}
