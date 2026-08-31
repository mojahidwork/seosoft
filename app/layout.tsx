import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Architopic Intelligence",
    template: "%s | Architopic Intelligence",
  },
  description:
    "Turn SERP evidence into semantic article outlines, website architecture, topic graphs, internal links, and six-month content roadmaps.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
