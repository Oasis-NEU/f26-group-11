import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { Suspense } from "react";
import { AppProvider } from "@/components/provider";
import { AppShell } from "@/components/shell";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "KhouryConnect — Find your people",
    template: "%s | KhouryConnect",
  },
  description:
    "Find your Northeastern courses, explore professors, and manage your course communities.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={geistSans.variable}
      data-scroll-behavior="smooth"
    >
      <body>
        <Suspense
          fallback={<div className="page-loading">Loading KhouryConnect…</div>}
        >
          <AppProvider>
            <AppShell>{children}</AppShell>
          </AppProvider>
        </Suspense>
      </body>
    </html>
  );
}
