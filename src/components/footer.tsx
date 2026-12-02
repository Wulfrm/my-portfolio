'use client'

import * as React from 'react'
import Link from 'next/link'
import { Github, Linkedin, Mail, FileText, GraduationCap, Briefcase, FlaskConical } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getSiteSettingsPublic } from '@/lib/data'
import { Button } from '@/components/ui/button'

interface FooterProps {
  sections: Array<{ name: string; displayName: string }>
}

const socialIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  github: Github,
  linkedin: Linkedin,
  email: Mail,
  researchgate: FileText,
  orcid: GraduationCap,
}

export function Footer({ sections }: FooterProps) {
  const [settings, setSettings] = React.useState<{
    siteTitle: string
    siteDescription: string
    socialLinks: Record<string, string> | null
    primaryColor: string
  }>({
    siteTitle: 'Portfolio',
    siteDescription: '',
    socialLinks: null,
    primaryColor: '#0033A0',
  })

  React.useEffect(() => {
    getSiteSettingsPublic().then(setSettings)
  }, [])

  const currentYear = new Date().getFullYear()

  return (
    <footer className="border-t border-border bg-muted/30" style={{ borderColor: 'hsl(var(--border))' }}>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4" aria-label="Home">
              <div
                className="h-10 w-10 rounded-lg flex items-center justify-center text-white font-bold text-xl"
                style={{ backgroundColor: settings.primaryColor }}
              >
                {settings.siteTitle.charAt(0)}
              </div>
              <span className="font-display font-semibold text-xl">{settings.siteTitle}</span>
            </Link>
            <p className="text-sm text-muted-foreground max-w-xs">{settings.siteDescription}</p>
            <div className="flex gap-4 mt-6">
              {settings.socialLinks && Object.entries(settings.socialLinks).map(([key, url]) => {
                const Icon = socialIcons[key]
                if (!Icon || !url) return null
                return (
                  <a
                    key={key}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={key.charAt(0).toUpperCase() + key.slice(1)}
                  >
                    <Icon className="h-5 w-5" />
                  </a>
                )
              })}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground mb-4">Navigation</h3>
            <nav className="flex flex-col gap-2">
              <Link href="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Home</Link>
              {sections.map((section) => (
                <Link
                  key={section.name}
                  href={`/#${section.name.toLowerCase()}`}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {section.displayName}
                </Link>
              ))}
              <Link href="/#contact" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Contact</Link>
            </nav>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground mb-4">Quick Links</h3>
            <nav className="flex flex-col gap-2">
              <Link href="/admin" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Admin Dashboard
              </Link>
              <Link href="/api/health" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Health Check
              </Link>
            </nav>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground mb-4">Connect</h3>
            <p className="text-sm text-muted-foreground mb-4">Open to opportunities and collaborations</p>
            <Link href="/#contact">
              <Button variant="outline" className="w-full" size="sm">
                Get In Touch
              </Button>
            </Link>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-muted-foreground">
              © {currentYear} {settings.siteTitle}. All rights reserved.
            </p>
            <p className="text-sm text-muted-foreground">
              Built with Next.js & Prisma
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}