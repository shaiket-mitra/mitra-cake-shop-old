// middleware.ts
import { NextRequest } from "next/server";
import { handleAuth } from "./app/proxy";

// Next.js 16+ Turbopack-compatible middleware entry
export async function middleware(request: NextRequest) {
  return handleAuth(request);
}

// Apply to specific routes only
export const config = {
  matcher: [
    "/login",
    "/signup",
    "/api/order",
    "/dashboard/:path*",
    "/api/dashboard/:path*",
  ],
};