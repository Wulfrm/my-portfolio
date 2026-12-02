import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const session = await getSession()

  if (!session) {
    return NextResponse.json({ user: null })
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, role: true, createdAt: true },
  })

  if (!user) {
    return NextResponse.json({ user: null })
  }

  return NextResponse.json({ user })
}