import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Source_Sans_3 } from "next/font/google";
import { Suspense } from "react";
import Link from "next/link";
import { HeaderNav } from "@/components/header-nav";
import "./globals.css";

const display = Bricolage_Grotesque({ variable: "--font-display-face", subsets: ["latin"], weight: ["500", "700", "800"] });
const body = Source_Sans_3({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Jobim — know how well you fit before you apply",
  description:
    "Jobim finds new jobs, scores each one against your resume, tailors your resume to the role using only what's true about you, and preps you for the interview.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = { themeColor: "#16233a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-paper">
        <header className="border-b border-line bg-paper">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
            <Link href="/" className="font-display text-2xl font-extrabold tracking-tight">
              jobim<span className="mark-have ms-0.5">.</span>
            </Link>
            <Suspense fallback={<div className="h-10" />}>
              <HeaderNav />
            </Suspense>
          </div>
        </header>
        <div className="flex-1 flex flex-col">{children}</div>
      </body>
    </html>
  );
}
