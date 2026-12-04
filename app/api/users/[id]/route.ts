import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { User } from '@/lib/models'
import { getAuthFromCookies } from '@/lib/auth'

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = getAuthFromCookies()
    if (!auth || (auth.role !== 'admin' && auth.role !== 'superadmin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    await connectDB()
    const body = await req.json()
    const allowed: Record<string, unknown> = {}
    if (body.permissions !== undefined) allowed.permissions = body.permissions
    if (body.urlGeneratorAccess !== undefined) allowed.urlGeneratorAccess = body.urlGeneratorAccess
    if (body.urlGeneratorPageEnabled !== undefined) allowed.urlGeneratorPageEnabled = body.urlGeneratorPageEnabled
    if (body.name) allowed.name = body.name
    const user = await User.findByIdAndUpdate(params.id, allowed, { new: true }).select('-password')
    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ success: true, user })
  } catch { return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = getAuthFromCookies()
    if (!auth || (auth.role !== 'admin' && auth.role !== 'superadmin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    await connectDB()

    if (auth.role === 'superadmin') {
      // SuperAdmin soft-delete: hidden from SuperAdmin view only
      // Admin and User dashboards still show this user normally
      await User.findByIdAndUpdate(params.id, { deletedBySuperAdmin: true })
      return NextResponse.json({ success: true })
    }

    // Admin soft-delete: hidden from Admin view only
    // SuperAdmin still sees this user (with a "deleted by admin" marker)
    const user = await User.findOne({ _id: params.id, adminId: auth.userId })
    if (!user) return NextResponse.json({ error: 'Not found or forbidden' }, { status: 404 })
    await User.findByIdAndUpdate(params.id, { deletedByAdmin: true })
    return NextResponse.json({ success: true })
  } catch { return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}
