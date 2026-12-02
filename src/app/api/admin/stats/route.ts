import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    await requireAuth()

    const [totalSections, totalItems, publishedItems, featuredItems, recentItems] = await Promise.all([
      prisma.section.count(),
      prisma.portfolioItem.count(),
      prisma.portfolioItem.count({ where: { isPublished: true } }),
      prisma.portfolioItem.count({ where: { isFeatured: true } }),
      prisma.portfolioItem.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { section: true },
      }),
    ])

    return NextResponse.json({
      totalSections,
      totalItems,
      publishedItems,
      featuredItems,
      recentItems: recentItems.map((item) => ({
        id: item.id,
        title: item.title,
        section: { displayName: item.section.displayName },
        isPublished: item.isPublished,
        isFeatured: item.isFeatured,
        createdAt: item.createdAt.toISOString(),
      })),
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Error fetching stats:', error)
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 })
  }
}