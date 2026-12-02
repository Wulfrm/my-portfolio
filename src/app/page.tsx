import { Metadata } from 'next'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { Hero } from '@/components/hero'
import { PortfolioSection } from '@/components/portfolio-section'
import { Contact } from '@/components/contact'
import { getAllSections, getSiteSettingsPublic, getFeaturedItems } from '@/lib/data'

export const metadata: Metadata = {
  title: 'Mechanical Engineering Portfolio',
  description: 'Mechanical Engineering student at QUT showcasing projects, research, and experience',
}

export default async function HomePage() {
  const [sections, settings, featuredItems] = await Promise.all([
    getAllSections(),
    getSiteSettingsPublic(),
    getFeaturedItems(3),
  ])

  const navigationSections = sections.map((s) => ({ name: s.name, displayName: s.displayName }))

  return (
    <div className="min-h-screen flex flex-col">
      <Header sections={navigationSections} />
      <main className="flex-1">
        <Hero />
        {sections.map((section) => (
          <PortfolioSection
            key={section.id}
            section={section}
            primaryColor={settings.primaryColor}
            secondaryColor={settings.secondaryColor}
          />
        ))}
        <Contact />
      </main>
      <Footer sections={navigationSections} />
    </div>
  )
}