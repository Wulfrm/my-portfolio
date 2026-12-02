'use client'

import * as React from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { getSiteSettingsPublic } from '@/lib/data'

export function Hero() {
  const [settings, setSettings] = React.useState<{
    heroTitle: string
    heroSubtitle: string
    heroImage: string | null
    primaryColor: string
    secondaryColor: string
  }>({
    heroTitle: 'Mechanical Engineer',
    heroSubtitle: 'Designing solutions through engineering excellence',
    heroImage: null,
    primaryColor: '#0033A0',
    secondaryColor: '#FFB81C',
  })

  React.useEffect(() => {
    getSiteSettingsPublic().then(setSettings)
  }, [])

  return (
    <section className="relative min-h-screen flex items-center justify-center pt-16 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-secondary/5" />
      {settings.heroImage && (
        <div className="absolute inset-0 opacity-10">
          <img
            src={settings.heroImage}
            alt=""
            className="h-full w-full object-cover"
            aria-hidden="true"
          />
        </div>
      )}

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6 animate-fade-in">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
            </span>
            Mechanical Engineering Student @ QUT
          </div>

          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-foreground mb-6 animate-slide-up">
            {settings.heroTitle}
          </h1>

          <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto animate-slide-up" style={{ animationDelay: '100ms' }}>
            {settings.heroSubtitle}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up" style={{ animationDelay: '200ms' }}>
            <Button size="lg" className="gap-2" asChild>
              <a href="#projects">
                View Projects
                <ArrowRight className="h-4 w-4" />
              </a>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <a href="#contact">
                Get In Touch
              </a>
            </Button>
          </div>

          <div className="mt-16 flex items-center justify-center gap-8 text-sm text-muted-foreground animate-fade-in" style={{ animationDelay: '400ms' }}>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full" style={{ backgroundColor: settings.primaryColor }} />
              <span>QUT Mechanical Engineering</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full" style={{ backgroundColor: settings.secondaryColor }} />
              <span>Brisbane, Australia</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span>Open to Opportunities</span>
            </div>
          </div>
        </div>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <Button variant="ghost" size="icon" className="h-12 w-12" asChild>
            <a href="#projects" aria-label="Scroll to projects">
              <ChevronDown className="h-6 w-6 text-muted-foreground" />
            </a>
          </Button>
        </div>
      </div>
    </section>
  )
}