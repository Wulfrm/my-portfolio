import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/providers'
import { getSiteSettingsPublic } from '@/lib/data'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'Mechanical Engineering Portfolio',
    template: '%s | Portfolio',
  },
  description: 'Mechanical Engineering student at QUT showcasing projects, research, and experience',
  keywords: ['mechanical engineering', 'portfolio', 'QUT', 'projects', 'research'],
  authors: [{ name: 'Mechanical Engineering Student' }],
  creator: 'Mechanical Engineering Student',
  publisher: 'Portfolio',
  robots: 'index, follow',
  openGraph: {
    type: 'website',
    locale: 'en_AU',
    url: 'https://portfolio.example.com',
    siteName: 'Portfolio',
    title: 'Mechanical Engineering Portfolio',
    description: 'Mechanical Engineering student at QUT showcasing projects, research, and experience',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Portfolio Preview',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mechanical Engineering Portfolio',
    description: 'Mechanical Engineering student at QUT showcasing projects, research, and experience',
    images: ['/og-image.png'],
  },
  verification: {
    google: 'google-site-verification-code',
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const settings = await getSiteSettingsPublic()

  return (
    <html lang="en-AU" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {settings.faviconUrl && <link rel="icon" href={settings.faviconUrl} />}
      </head>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased bg-background text-foreground`}
        style={{
          '--font-primary': 'var(--font-inter)',
          '--font-display': 'var(--font-inter)',
          '--font-mono': 'var(--font-jetbrains)',
        } as React.CSSProperties}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}