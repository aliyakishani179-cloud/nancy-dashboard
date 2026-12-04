import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { Admin } from '@/lib/models'
import { getAuthFromCookies, hashPassword } from '@/lib/auth'

export async function GET() {
  try {
    const auth = getAuthFromCookies()
    if (!auth || auth.role !== 'superadmin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()
    const admins = await Admin.find().sort({ createdAt: -1 })
    return NextResponse.json({ admins })
  } catch { return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const auth = getAuthFromCookies()
    if (!auth || auth.role !== 'superadmin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()
    const { name, email, password, urlGeneratorPageAccess, allowedSitePages } = await req.json()
    if (!name || !email || !password) return NextResponse.json({ error: 'All fields required' }, { status: 400 })
    const exists = await Admin.findOne({ email: email.toLowerCase() })
    if (exists) return NextResponse.json({ error: 'Email already in use' }, { status: 409 })
    const admin = await Admin.create({
      name,
      email: email.toLowerCase(),
      password: await hashPassword(password),
      plainPassword: password,
      createdBy: auth.userId,
      urlGeneratorPageAccess: urlGeneratorPageAccess !== false,
      ...(allowedSitePages ? { allowedSitePages } : {}),
    })
    return NextResponse.json({ success: true, admin: admin.toObject() })
  } catch { return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}
