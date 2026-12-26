import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Inter } from 'next/font/google'
import './globals.css'
import { NewDay } from '@/components/NewDay'
import { PageSwitch } from '@/components/PageSwitch'
import { RestTimerBar } from '@/components/RestTimerBar'
import { TimezoneSync } from '@/components/TimezoneSync'
import { SITE_URL } from '@/lib/site'
import { lora } from './fonts'

const inter = Inter({ subsets: ['latin'] })

export const viewport: Viewport = {
  themeColor: '#6b5b7b',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: 'Ironza',
  title: { default: 'Ironza', template: '%s · Ironza' },
  description:
    'Ironza (gym.florea.lol) is a gym tracker: plan your weekly split, log every set with a rest timer, keep your streak and track calories and macros.',
  // Link previews in chats and on social media.
  openGraph: {
    type: 'website',
    siteName: 'Ironza',
    images: [{ url: '/icon-512x512.png', width: 512, height: 512, alt: 'Ironza' }],
  },
  twitter: { card: 'summary' },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Ironza',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} ${lora.variable}`}>
        <PageSwitch>{children}</PageSwitch>
        <RestTimerBar />
        <TimezoneSync />
        <NewDay />
      </body>
    </html>
  )
}
