import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { PreferencesProvider } from "@/context/PreferencesContext";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PrayPal - Your Daily Prayer Companion",
  description: "Build consistent prayer and meditation habits with PrayPal. Your spiritual companion app for daily devotion, guided prayers, and community support.",
  keywords: ["prayer", "meditation", "spiritual", "devotion", "faith", "mindfulness", "prayer app"],
  openGraph: {
    title: "PrayPal - Your Daily Prayer Companion",
    description: "Build consistent prayer and meditation habits with PrayPal.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased`}>
        <AuthProvider>
          <PreferencesProvider>
            {children}
          </PreferencesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
