import { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import React from "react";

import "../styles/globals.css";
import { TooltipProvider } from "@/common/components/ui/tooltip";
import { ThemeProvider } from "@/modules/room/context/app.themeProvider";
import RecoilContextProvider from "@/modules/room/context/recoil.contextProvider";

export const metadata: Metadata = {
  title: {
    default: "Digiboard — real-time collaborative whiteboard",
    template: "%s · Digiboard",
  },
  description:
    "Sketch, brainstorm and chat together on an infinite-feeling whiteboard. No sign-up: create a room and share the link.",
  applicationName: "Digiboard",
  openGraph: {
    title: "Digiboard — real-time collaborative whiteboard",
    description: "Create a room, share the link and draw together in real time.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#111113" },
  ],
};

const inter = Inter({ subsets: ["latin"], display: "swap" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.className} suppressHydrationWarning>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider delayDuration={300}>
            <RecoilContextProvider>{children}</RecoilContextProvider>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
