import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Plus_Jakarta_Sans } from "next/font/google";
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
    >
      <body className="min-h-full bg-bg text-body text-text">
        <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
