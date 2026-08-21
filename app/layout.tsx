import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CivicProof — From Resolved to Proven Resolved",
  description:
    "CivicProof is an AI-powered civic outcome and accountability platform that helps municipalities move from simple complaint closure to evidence-backed, durable infrastructure outcomes.",
  keywords: [
    "civic technology",
    "govtech",
    "infrastructure management",
    "AI accountability",
    "municipality platform",
    "civic complaints",
  ],
  openGraph: {
    title: "CivicProof — From Resolved to Proven Resolved",
    description: "Predict. Prove. Improve. Turning civic complaints into durable, evidence-backed infrastructure outcomes.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full flex flex-col antialiased">
        {children}
      </body>
    </html>
  );
}
