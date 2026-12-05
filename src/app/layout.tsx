import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Postman Reference — Workspace Demo",
  description:
    "A local Postman-inspired API workspace with safe deterministic mock responses.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
