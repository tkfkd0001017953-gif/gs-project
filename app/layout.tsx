import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { IBM_Plex_Sans_KR, Geist_Mono } from 'next/font/google'
import './globals.css'

const plex = IBM_Plex_Sans_KR({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-plex' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: '스케줄 내비 — 내일 일정 1분 정리',
  description: '내일 시간표와 할 일을 적으면 빈 시간에 자동으로 배치해 드려요.',
  generator: 'v0.app',
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#fdf8f9',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ko" className={`${plex.variable} ${geistMono.variable} bg-background`}>
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
