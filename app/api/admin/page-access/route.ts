import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { Admin } from '@/lib/models'
import { getAuthFromCookies } from '@/lib/auth'

export async function GET(req: NextRequest) {
  try {
    const auth = getAuthFromCookies()
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()

    const { searchParams } = new URL(req.url)
    const adminId = searchParams.get('adminId')
    if (!adminId) return NextResponse.json({ pageAccess: null })

    const admin = await Admin.findById(adminId).select('pageAccess urlGeneratorPageAccess')
    if (!admin) return NextResponse.json({ pageAccess: null })

    const pageAccess = admin.pageAccess || {
      dashboard: true, users: true, leads: true, permissions: true, cardDetails: true, rentCard: true
    }
    return NextResponse.json({
      pageAccess,
      urlGeneratorPageAccess: admin.urlGeneratorPageAccess !== false
    })
  } catch { return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}
