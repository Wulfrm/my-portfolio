import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
export const dynamic = 'force-dynamic'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { clearSettingsCache } from '@/lib/settings'

const sectionSchema = z.object({
  name: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/),
  displayName: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  icon: z.string().max(50).optional(),
  order: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
})

export async function GET() {
  try {
    const sections = await prisma.section.findMany({
      include: {
        _count: { select: { items: true } },
      },
      orderBy: { order: 'asc' },
    })
    return NextResponse.json(sections)
  } catch (error) {
    console.error('Error fetching sections:', error)
    return NextResponse.json({ error: 'Failed to fetch sections' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAuth()
    const body = await request.json()
    const validated = sectionSchema.parse(body)

    const section = await prisma.section.create({
      data: validated,
    })

    clearSettingsCache()
    return NextResponse.json(section, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.flatten().fieldErrors }, { status: 400 })
    }
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Error creating section:', error)
    return NextResponse.json({ error: 'Failed to create section' }, { status: 500 })
  }
}