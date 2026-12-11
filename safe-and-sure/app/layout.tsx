import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: "Safe and Sure Projects — Engineering Intelligent Industrial Automation",
  description:
    "Electrical power, PLC logic, drives, and plant automation engineered from concept to commissioning for continuous operations.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased selection:bg-[#2DA308] selection:text-[#F5F5F7]">
        {children}
      </body>
    </html>
  );
}
