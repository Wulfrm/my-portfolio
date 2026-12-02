import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/prisma'

const contactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  subject: z.string().min(5).max(200),
  message: z.string().min(10).max(5000),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = contactSchema.parse(body)

    // Store in database
    await prisma.media.create({
      data: {
        filename: `contact-${Date.now()}.json`,
        url: '',
        mimeType: 'application/json',
        size: JSON.stringify(validated).length,
        alt: `Contact form submission from ${validated.name}`,
      },
    })

    // In production, you would send an email here using a service like:
    // - Resend
    // - SendGrid
    // - Nodemailer with SMTP
    // For now, we'll just log it
    console.log('Contact form submission:', validated)

    return NextResponse.json({ success: true, message: 'Message sent successfully' })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.flatten().fieldErrors },
        { status: 400 }
      )
    }
    console.error('Contact form error:', error)
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 })
  }
}