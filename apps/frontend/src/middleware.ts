import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/signin",
  },
  secret:
    process.env.NEXTAUTH_SECRET ??
    process.env.AUTH_SECRET ??
    "pulseops-akash-jadon-session-secret-v1",
});

export const config = {
  matcher: [
    /*
     * Protect every route EXCEPT:
     *  – /signin, /signup, /reset-password, /verification, /shared
     *  – /api (NextAuth, /api/v1 serverless routes, /api/mcp, /api/upload)
     *  – _next (static assets), favicon, public images
     */
    "/((?!signin|signup|reset-password|verification|shared|api|_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpg|jpeg|svg|ttf|otf|webp)$).*)",
  ],
};
