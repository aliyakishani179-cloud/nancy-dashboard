import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { Admin } from '@/lib/models'
import { getAuthFromCookies } from '@/lib/auth'

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = getAuthFromCookies()
    if (!auth || auth.role !== 'superadmin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()
    await Admin.findByIdAndDelete(params.id)
    return NextResponse.json({ success: true })
  } catch { return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = getAuthFromCookies()
    if (!auth || auth.role !== 'superadmin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()
    const body = await req.json()
    const admin = await Admin.findByIdAndUpdate(params.id, body, { new: true }).select('-password')
    if (!admin) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ success: true, admin })
  } catch { return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}
