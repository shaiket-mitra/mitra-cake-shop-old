// app/proxy.ts
import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

/**
 * Handles authentication and role-based redirects.
 */
export async function handleAuth(request: NextRequest) {
    const token = await getToken({ req: request });
    const pathname = request.nextUrl.pathname;

    // Redirect logged-in users away from login/signup
    if (token && (pathname.startsWith("/login") || pathname.startsWith("/signup"))) {
        return NextResponse.redirect(new URL("/", request.url));
    }

    // Redirect non-logged-in users trying to access orders
    if (!token && pathname.startsWith("/api/order")) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    // Redirect non-logged-in users from dashboard
    if (!token && (pathname.startsWith("/dashboard") || pathname.startsWith("/api/dashboard"))) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    // Admin-only pages
    if (token?.role !== "Admin" && (pathname.startsWith("/dashboard/admin") || pathname.startsWith("/api/dashboard/admin"))) {
        return NextResponse.redirect(new URL("/logout", request.url));
    }

    // Seller or Admin pages
    if (!["Admin", "Seller"].includes(token?.role as string) &&
        (pathname.startsWith("/dashboard/seller") || pathname.startsWith("/api/dashboard/seller"))) {
        return NextResponse.redirect(new URL("/logout", request.url));
    }

    return NextResponse.next();
}