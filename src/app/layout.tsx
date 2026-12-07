import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SplashScreen } from "@/components/splash/splash-screen";
import { SPLASH_SKIP_SCRIPT } from "@/components/splash/splash-skip";
import "./globals.css";

const satoshi = localFont({
  src: "../../public/fonts/Satoshi-Variable.woff2",
  variable: "--font-satoshi",
  weight: "300 900",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Pelita Care",
  description: "Gerakan Pelita Care RW 03 Cempaka Putih Barat",
  robots: { index: false, follow: false },
  icons: { apple: "/brand/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Pelita Care", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F3F3FD",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${satoshi.variable} ${jakarta.variable} h-full antialiased`}
      // SPLASH_SKIP_SCRIPT may add data-splash before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SPLASH_SKIP_SCRIPT }} />
      </head>
      <body className="min-h-full bg-bg text-body text-text">
        <SplashScreen />
        <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
