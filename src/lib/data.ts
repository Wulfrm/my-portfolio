import { prisma } from './prisma'
import { getSiteSettings } from './settings'

export interface PortfolioSection {
  id: string
  name: string
  displayName: string
  description: string | null
  icon: string | null
  order: number
  isActive: boolean
  items: PortfolioItem[]
}

export interface PortfolioItem {
  id: string
  title: string
  subtitle: string | null
  description: string
  shortDesc: string | null
  imageUrl: string | null
  images: string[]
  tags: string[]
  links: Record<string, string> | null
  metadata: Record<string, unknown> | null
  order: number
  isPublished: boolean
  isFeatured: boolean
  startDate: Date | null
  endDate: Date | null
  location: string | null
  sectionId: string
  createdAt: Date
  updatedAt: Date
}

export async function getAllSections(): Promise<PortfolioSection[]> {
  const sections = await prisma.section.findMany({
    where: { isActive: true },
    include: {
      items: {
        where: { isPublished: true },
        orderBy: [{ isFeatured: 'desc' }, { order: 'asc' }, { createdAt: 'desc' }],
      },
    },
    orderBy: { order: 'asc' },
  })
  return sections as unknown as PortfolioSection[]
}

export async function getSectionByName(name: string): Promise<PortfolioSection | null> {
  const section = await prisma.section.findUnique({
    where: { name },
    include: {
      items: {
        where: { isPublished: true },
        orderBy: [{ isFeatured: 'desc' }, { order: 'asc' }, { createdAt: 'desc' }],
      },
    },
  })
  return section as unknown as PortfolioSection | null
}

export async function getFeaturedItems(limit = 6): Promise<PortfolioItem[]> {
  const items = await prisma.portfolioItem.findMany({
    where: { isPublished: true, isFeatured: true },
    include: { section: true },
    orderBy: { order: 'asc' },
    take: limit,
  })
  return items as unknown as PortfolioItem[]
}

export async function getAllItems(): Promise<PortfolioItem[]> {
  const items = await prisma.portfolioItem.findMany({
    where: { isPublished: true },
    include: { section: true },
    orderBy: [{ section: { order: 'asc' } }, { isFeatured: 'desc' }, { order: 'asc' }],
  })
  return items as unknown as PortfolioItem[]
}

export async function getItemById(id: string): Promise<PortfolioItem | null> {
  const item = await prisma.portfolioItem.findUnique({
    where: { id },
    include: { section: true },
  })
  return item as unknown as PortfolioItem | null
}

export async function getAllSectionsAdmin(): Promise<PortfolioSection[]> {
  const sections = await prisma.section.findMany({
    include: {
      items: {
        orderBy: [{ isPublished: 'desc' }, { isFeatured: 'desc' }, { order: 'asc' }],
      },
    },
    orderBy: { order: 'asc' },
  })
  return sections as unknown as PortfolioSection[]
}

export async function getSiteSettingsPublic() {
  const settings = await getSiteSettings()
  return {
    siteTitle: settings.siteTitle,
    siteDescription: settings.siteDescription,
    heroTitle: settings.heroTitle,
    heroSubtitle: settings.heroSubtitle,
    heroImage: settings.heroImage,
    primaryColor: settings.primaryColor,
    secondaryColor: settings.secondaryColor,
    accentColor: settings.accentColor,
    socialLinks: settings.socialLinks,
    seoTitle: settings.seoTitle,
    seoDescription: settings.seoDescription,
    seoImage: settings.seoImage,
    faviconUrl: settings.faviconUrl,
  }
}