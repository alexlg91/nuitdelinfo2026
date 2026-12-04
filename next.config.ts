import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Prisma embarque un moteur natif : on le laisse hors du bundle serveur.
  serverExternalPackages: ["@prisma/client", ".prisma/client"],
  poweredByHeader: false,
  // Pas d'indicateur Next.js en bas à gauche de l'écran pendant le développement
  devIndicators: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
