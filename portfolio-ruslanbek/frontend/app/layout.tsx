import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ruslanbek Nuraddinov — Backend Developer",
  description: "Backend Developer from Uzbekistan. NestJS, PostgreSQL, Docker, TypeScript, REST API.",
  keywords: ["backend", "nestjs", "postgresql", "docker", "typescript", "uzbekistan"],
  authors: [{ name: "Ruslanbek Nuraddinov" }],
  openGraph: {
    title: "Ruslanbek Nuraddinov — Backend Developer",
    description: "Building scalable APIs, robust microservices, and production-ready backends.",
    url: "https://nuraddinovruslan.vercel.app",
    siteName: "Ruslanbek Nuraddinov Portfolio",
    locale: "uz_UZ",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Ruslanbek Nuraddinov — Backend Developer",
    description: "NestJS, PostgreSQL, Docker, TypeScript",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  );
}
