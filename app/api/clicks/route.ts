import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { Click, User } from '@/lib/models'
import { getAuthFromCookies } from '@/lib/auth'

export async function GET() {
  try {
    const auth = getAuthFromCookies()
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()
    const user = await User.findById(auth.userId)
    const clicks = await Click.find({ userSlug: user?.slug || '' }).sort({ createdAt: -1 })

    // Group by siteName+landingUrl, but keep all individual click details
    const grouped: Record<string, {
      siteName: string; landingUrl: string
      total: number; mobile: number; desktop: number; tablet: number
      details: { device: string; deviceModel: string; country: string; state: string; city: string; ip: string; userAgent: string; createdAt: string }[]
    }> = {}

    for (const c of clicks) {
      const key = `${c.siteName}||${c.landingUrl}`
      if (!grouped[key]) {
        grouped[key] = { siteName: c.siteName, landingUrl: c.landingUrl, total: 0, mobile: 0, desktop: 0, tablet: 0, details: [] }
      }
      grouped[key].total++
      if (c.device === 'Mobile') grouped[key].mobile++
      else if (c.device === 'Tablet') grouped[key].tablet++
      else grouped[key].desktop++
      grouped[key].details.push({
        device: c.device || 'Desktop',
        deviceModel: c.deviceModel || 'Unknown',
        country: c.country || 'Unknown',
        state: (c as any).state || 'Unknown',
        city: c.city || 'Unknown',
        ip: c.ip || '',
        userAgent: c.userAgent || '',
        createdAt: c.createdAt?.toISOString?.() || '',
      })
    }

    return NextResponse.json({ clicks: Object.values(grouped) })
  } catch { return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}

export async function DELETE() {
  try {
    const auth = getAuthFromCookies()
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()
    const user = await User.findById(auth.userId)
    await Click.deleteMany({ userSlug: user?.slug })
    return NextResponse.json({ success: true })
  } catch { return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}
