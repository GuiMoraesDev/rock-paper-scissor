import type { Metadata } from "next";
import { Jersey_15 } from "next/font/google";
import "@/styles/globals.css";
import { Toaster } from "@/components/atoms/Toaster";
import { AppProvider } from "@/providers/AppProvider";
import { MuteButton } from "./_src/components/MuteButton";

const pixelFont = Jersey_15({
  weight: "400",
  subsets: ["latin", "latin-ext"],
  variable: "--font-pixel",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://rock-paper-scissor.guimoraes.dev/"),
  title: "Rock Paper Scissors - Multiplayer",
  description:
    "A fun multiplayer Rock Paper Scissors game. Challenge friends in real-time!",
  keywords: ["rock paper scissors", "multiplayer", "online game", "real-time"],
  icons: {
    icon: "/favicon.ico",
    apple: "/assets/rock_paper-scissor-logo.png",
  },
  openGraph: {
    title: "Rock Paper Scissors - Multiplayer",
    description:
      "A fun multiplayer Rock Paper Scissors game. Challenge friends in real-time!",
    type: "website",
    images: [{ url: "/assets/rock_paper-scissor-logo.png" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Rock Paper Scissors - Multiplayer",
    description:
      "A fun multiplayer Rock Paper Scissors game. Challenge friends in real-time!",
    images: ["/assets/rock_paper-scissor-logo.png"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={pixelFont.variable}>
      <body className="overflow-x-clip bg-night font-fun text-3xl leading-7 text-cream">
        <AppProvider>{children}</AppProvider>
        <MuteButton />

        <Toaster />
      </body>
    </html>
  );
}
