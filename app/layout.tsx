import type React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import "./globals.css"

export const metadata: Metadata = {
  title: "የሰንበት ት/ቤቶች አንድነት ቴክኖሎጂ ትስስር ዳሰሳ",
  description: "በኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተ ክርስቲያን የአዲስ አበባ ሃገረስብከት ሰንበት ት/ቤቶች አንድነት ቴክኖሎጂ ትስስር ማስተባበሪያ ክፍል ዳሰሳ ቅጽ",
  generator: "v0.app",
  keywords: ["Ethiopian Orthodox", "Sunday School", "Technology Integration", "Survey", "EOTC"],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="am" suppressHydrationWarning>
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable}`}>
        <Suspense fallback={<div>Loading...</div>}>{children}</Suspense>
        <Analytics />
      </body>
    </html>
  )
}
