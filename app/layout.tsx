import { ThemeProvider } from "@/components/providers/theme-provider";
import { ToasterProvider } from "@/components/providers/toaster-provider";
import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import QueryProvider from "./providers/QueryProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000/";

export const metadata: Metadata = {
  title: {
    template: "%s | Abejen",
    default: "Abejen",
  },
  description: "Your shortcut to Grade 8 success.",
  metadataBase: new URL(baseUrl),
  openGraph: {
    title: "Abejen",
    description: "Your shortcut to Grade 8 success.",
    type: "website",
    siteName: "Abejen",
    url: baseUrl,
    images: [
      {
        url: `${baseUrl}/opengraph-image.png`,
        width: 1024,
        height: 1024,
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" className="scroll-smooth md:scroll-auto" suppressHydrationWarning>
        <meta property="og:title" content="Abejen" />
        <meta property="og:description" content="Your shortcut to Grade 8 success." />
        <meta
          property="og:image"
          content={`${baseUrl}/opengraph-image.png`}
        />
        <meta property="og:url" content={baseUrl} />
        <body
          className={`${geistSans.variable} ${geistMono.variable} antialiased `}
        >
          <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
            <main>
              <ToasterProvider />
              <QueryProvider>{children}</QueryProvider>
            </main>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
