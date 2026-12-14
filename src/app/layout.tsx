import type { Metadata, Viewport } from "next";
import { Space_Grotesk } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import CursorGlow from "@/components/site/CursorGlow";
import { sharedMetadata } from "@/lib/seo";
import { THEME_SCRIPT } from "@/lib/theme";

const grotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-grotesk",
  display: "swap",
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = sharedMetadata;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "dark",
  themeColor: "#000000",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={grotesk.variable}>
      <head>
        {/* Applies the saved theme before first paint — no flash. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* Lets the hero keep its pieces hidden until the GSAP intro starts (no flash). */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js-intro')" }} />
      </head>
      <body className="min-h-screen" suppressHydrationWarning>
        {children}
        <CursorGlow />
        <Toaster
          position="bottom-right"
          toastOptions={{
            className:
              "!bg-card !text-fg !border !border-[rgb(var(--line)/0.12)] !rounded-xl !font-sans",
          }}
        />
      </body>
    </html>
  );
}
