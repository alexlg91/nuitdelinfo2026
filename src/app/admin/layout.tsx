import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Administration · Journal des erreurs — Le Panthéon du Progrès",
  robots: { index: false, follow: false },
};

/** Les pages admin défilent normalement (le musée, lui, bloque le scroll du body). */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="fixed inset-0 overflow-y-auto bg-[#0b0d12] [--accent:#d4a63c]">{children}</div>;
}
