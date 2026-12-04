import { comparePassword, signToken } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { Admin, SuperAdmin, User } from '@/lib/models'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    await connectDB()
    const { email, password } = await req.json()
    if (!email || !password) return NextResponse.json({ error: 'Email and password required' }, { status: 400 })

    const lowerEmail = email.toLowerCase().trim()

    // Check SuperAdmin
    const saAccount = await SuperAdmin.findOne({ email: lowerEmail })
    if (saAccount) {
      const valid = await comparePassword(password, saAccount.password)
      if (!valid) return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
      const token = signToken({ userId: saAccount._id.toString(), email: saAccount.email, role: 'superadmin' })
      const res = NextResponse.json({ success: true, role: 'superadmin', name: saAccount.name, email: saAccount.email })
      res.cookies.set('nancy-token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 604800, path: '/' })
      return res
    }

    // Check Admin
    const adminAccount = await Admin.findOne({ email: lowerEmail })
    if (adminAccount) {
      const valid = await comparePassword(password, adminAccount.password)
      if (!valid) return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
      const token = signToken({ userId: adminAccount._id.toString(), email: adminAccount.email, role: 'admin' })
      const res = NextResponse.json({ success: true, role: 'admin', name: adminAccount.name, email: adminAccount.email })
      res.cookies.set('nancy-token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 604800, path: '/' })
      return res
    }

    // Check User
    const userAccount = await User.findOne({ email: lowerEmail })
    if (userAccount) {
      const valid = await comparePassword(password, userAccount.password)
      if (!valid) return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
      const token = signToken({ userId: userAccount._id.toString(), email: userAccount.email, role: 'user', slug: userAccount.slug })
      const res = NextResponse.json({ success: true, role: 'user', name: userAccount.name, email: userAccount.email })
      res.cookies.set('nancy-token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 604800, path: '/' })
      return res
    }

    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
  } catch (e) {
    console.error('Login error:', e)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
