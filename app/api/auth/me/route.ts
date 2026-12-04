import { NextResponse } from 'next/server'
import { getAuthFromCookies } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { SuperAdmin, Admin, User } from '@/lib/models'

export async function GET() {
  try {
    const auth = getAuthFromCookies()
    if (!auth) return NextResponse.json({ user: null }, { status: 401 })
    await connectDB()
    let account = null
    if (auth.role === 'superadmin') account = await SuperAdmin.findById(auth.userId).select('-password')
    else if (auth.role === 'admin') account = await Admin.findById(auth.userId).select('-password')
    else account = await User.findById(auth.userId).select('-password')
    if (!account) return NextResponse.json({ user: null }, { status: 401 })
    return NextResponse.json({ user: { ...account.toObject(), role: auth.role } })
  } catch { return NextResponse.json({ user: null }, { status: 500 }) }
}
