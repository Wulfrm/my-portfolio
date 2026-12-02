import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
export const dynamic = 'force-dynamic'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { clearSettingsCache } from '@/lib/settings'

const settingsSchema = z.object({
  siteTitle: z.string().min(1).max(100).optional(),
  siteDescription: z.string().max(500).optional(),
  heroTitle: z.string().min(1).max(200).optional(),
  heroSubtitle: z.string().max(500).optional(),
  heroImage: z.string().url().optional().nullable(),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  fontPrimary: z.string().max(100).optional(),
  fontDisplay: z.string().max(100).optional(),
  fontMono: z.string().max(100).optional(),
  borderRadius: z.string().optional(),
  spacingScale: z.string().optional(),
  animationEnabled: z.boolean().optional(),
  darkModeDefault: z.boolean().optional(),
  showThemeToggle: z.boolean().optional(),
  customCss: z.string().optional().nullable(),
  socialLinks: z.record(z.string().url()).optional().nullable(),
  seoTitle: z.string().max(100).optional().nullable(),
  seoDescription: z.string().max(200).optional().nullable(),
  seoImage: z.string().url().optional().nullable(),
  faviconUrl: z.string().url().optional().nullable(),
})

export async function GET() {
  try {
    const settings = await prisma.siteSettings.findFirst()
    if (!settings) {
      return NextResponse.json(null)
    }
    return NextResponse.json(settings)
  } catch (error) {
    console.error('Error fetching settings:', error)
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAuth()
    const body = await request.json()
    const validated = settingsSchema.parse(body)

    const existing = await prisma.siteSettings.findFirst()

    let settings
    const data = {
      ...validated,
      socialLinks: validated.socialLinks as any,
      seoTitle: validated.seoTitle as any,
      seoDescription: validated.seoDescription as any,
      seoImage: validated.seoImage as any,
      faviconUrl: validated.faviconUrl as any,
      heroImage: validated.heroImage as any,
      customCss: validated.customCss as any,
    }
    if (existing) {
      settings = await prisma.siteSettings.update({
        where: { id: existing.id },
        data,
      })
    } else {
      settings = await prisma.siteSettings.create({
        data,
      })
    }

    clearSettingsCache()
    return NextResponse.json(settings)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.flatten().fieldErrors }, { status: 400 })
    }
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Error updating settings:', error)
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 })
  }
}