import type { Metadata } from "next";
import { VT323 } from "next/font/google";
import "98.css";
import "./globals.css";

// 98.css supplies the body font (Pixelated MS Sans Serif).
// VT323 is used only for the Winamp-style LCD readouts.
const vt323 = VT323({
  variable: "--font-vt323",
  weight: "400",
  subsets: ["latin"],
});

const title = "Max Allison | Software engineer and musician";
const description =
  "I work at Autopoiesis Sciences and I’m interested in AI for scientific discovery. Explore my 3D MRI, software projects, instruments and music.";
export const metadata: Metadata = {
  metadataBase: new URL("https://maxballison.com"),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: {
    title, description, type: "website", url: "/",
    images: [{ url: "/desktop/share.jpg", width: 1200, height: 630,
      alt: "Max Allison’s retro desktop, MRI viewer and MaxAmp music player" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/desktop/share.jpg"] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${vt323.variable} h-full`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
