import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AppNavigation } from "@/features/layout/components/app-navigation";

export const metadata: Metadata = {
  title: "Examly | Banco de preguntas",
  description: "Banco local de preguntas para certificaciones."
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps): ReactNode {
  return (
    <html lang="es">
      <body><AppNavigation />{children}</body>
    </html>
  );
}
