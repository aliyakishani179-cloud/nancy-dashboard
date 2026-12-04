import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { Lead, User } from '@/lib/models'
import { getAuthFromCookies } from '@/lib/auth'

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = getAuthFromCookies()
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()

    const lead = await Lead.findById(params.id)
    if (!lead) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (auth.role === 'user') {
      // User soft-delete: hidden from user view only — admin & superadmin still see it
      const user = await User.findById(auth.userId)
      if (!user || lead.userSlug !== user.slug) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
      await Lead.findByIdAndUpdate(params.id, { userHidden: true })
      return NextResponse.json({ success: true })
    }

    if (auth.role === 'admin') {
      // Admin soft-delete: hidden from admin view only — user & superadmin still see it
      const users = await User.find({ adminId: auth.userId }).select('slug')
      const slugs = users.map((u: { slug: string }) => u.slug)
      if (!slugs.includes(lead.userSlug)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
      await Lead.findByIdAndUpdate(params.id, { adminHidden: true })
      return NextResponse.json({ success: true })
    }

    // SuperAdmin soft-delete: hidden from superadmin view only — admin & user still see it
    await Lead.findByIdAndUpdate(params.id, { superAdminHidden: true })
    return NextResponse.json({ success: true })
  } catch { return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}
