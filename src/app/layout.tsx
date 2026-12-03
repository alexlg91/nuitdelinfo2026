import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ErrorReporter } from "@/components/system/ErrorReporter";

export const metadata: Metadata = {
  title: "Le Musée des Réussites de l'Humanité (2006–2046)",
  description:
    "Musée 3D interactif — quarante ans de réussites humaines, de l'iPhone à l'immortalité. Nuit de l'Info 2026 · Équipe M1 Cyber · Université Catholique de Lille (FGES · École du Numérique).",
  authors: [{ name: "M1 Cyber — ROIG Reda, DUEZ Bastien, Seneschael Mattieu, LEGER Alexandre" }],
  icons: { icon: "/logos/nuit-info-2026.png" },
};

export const viewport: Viewport = {
  themeColor: "#0b0d12",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <ErrorReporter />
        {children}
      </body>
    </html>
  );
}
