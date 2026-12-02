import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";

const body = Figtree({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Jobim — know how well you fit before you apply",
  description:
    "Jobim finds new jobs, scores each one against your resume, tailors your resume to the role using only what's true about you, and preps you for the interview.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = { themeColor: "#2445c7" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-paper">{children}</body>
    </html>
  );
}
