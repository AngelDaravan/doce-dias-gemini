import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "La Correspondencia de Santa | Oficina Postal del Polo Norte",
  description:
    "Escribe tu carta para Santa Claus, envíala al Polo Norte y recibe una cálida postal de respuesta en segundos.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col text-[#1f2937] font-sans relative overflow-x-hidden">
        <div
          aria-hidden="true"
          className="snow-layer pointer-events-none fixed inset-0 z-0 opacity-75"
        />
        <div className="relative z-10 flex min-h-full flex-1 flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
