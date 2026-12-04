import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ErrorReporter } from "@/components/system/ErrorReporter";

export const metadata: Metadata = {
  title: "Le Panthéon du Progrès (2006–2046)",
  applicationName: "Le Panthéon du Progrès",
  description:
    "Le Panthéon du Progrès : un musée 3D interactif, quarante ans de réussites humaines à visiter à la première personne. Nuit de l'Info 2026 · Équipe M1 Cyber · Université Catholique de Lille (FGES · École du Numérique).",
  authors: [{ name: "M1 Cyber — ROIG Reda, DUEZ Bastien, Seneschael Mattieu, LEGER Alexandre" }],
  openGraph: { title: "Le Panthéon du Progrès", siteName: "Le Panthéon du Progrès", locale: "fr_FR", type: "website" },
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
