import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const itemSchema = z.object({
  title: z.string().min(1).max(200),
  subtitle: z.string().max(200).optional().nullable(),
  description: z.string().min(1),
  shortDesc: z.string().max(500).optional().nullable(),
  imageUrl: z.string().url().optional().nullable(),
  images: z.array(z.string().url()).default([]),
  tags: z.array(z.string()).default([]),
  links: z.record(z.string().url()).optional().nullable(),
  metadata: z.record(z.unknown()).optional().nullable(),
  order: z.number().int().min(0).default(0),
  isPublished: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
  location: z.string().max(200).optional().nullable(),
  sectionId: z.string().min(1),
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const sectionId = searchParams.get('sectionId')
    const published = searchParams.get('published')

    const where: Record<string, unknown> = {}
    if (sectionId) where.sectionId = sectionId
    if (published === 'true') where.isPublished = true
    if (published === 'false') where.isPublished = false

    const items = await prisma.portfolioItem.findMany({
      where,
      include: { section: true },
      orderBy: [{ section: { order: 'asc' } }, { isFeatured: 'desc' }, { order: 'asc' }],
    })

    return NextResponse.json(items)
  } catch (error) {
    console.error('Error fetching items:', error)
    return NextResponse.json({ error: 'Failed to fetch items' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAuth()
    const body = await request.json()
    const validated = itemSchema.parse(body)

    const item = await prisma.portfolioItem.create({
      data: {
        ...validated,
        links: validated.links as Record<string, string> | undefined,
        metadata: validated.metadata as Record<string, unknown> | undefined,
        startDate: validated.startDate ? new Date(validated.startDate) : null,
        endDate: validated.endDate ? new Date(validated.endDate) : null,
      },
      include: { section: true },
    })

    return NextResponse.json(item, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.flatten().fieldErrors }, { status: 400 })
    }
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Error creating item:', error)
    return NextResponse.json({ error: 'Failed to create item' }, { status: 500 })
  }
}