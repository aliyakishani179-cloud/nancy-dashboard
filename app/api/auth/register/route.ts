import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { User } from '@/lib/models'
import { hashPassword, signToken } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    await connectDB()
    const { name, email, password } = await req.json()
    if (!name || !email || !password) return NextResponse.json({ error: 'All fields required' }, { status: 400 })
    if (password.length < 6) return NextResponse.json({ error: 'Password min 6 chars' }, { status: 400 })

    const exists = await User.findOne({ email: email.toLowerCase() })
    if (exists) return NextResponse.json({ error: 'Email already registered' }, { status: 409 })

    const slug = `${name.toLowerCase().replace(/[^a-z0-9]/g,'-').replace(/-+/g,'-')}${Math.floor(Math.random()*9999)}`
    const user = await User.create({ name, email: email.toLowerCase(), password: await hashPassword(password), slug, role: 'user', permissions: { login:true,google:true,refund:true,review:true,faceverify:true,postslist:true,helpline:true,paypal:true,tryst:true,slixa:true,ondate:true,rentmen:true,ts4rent:true,debit:true,credit:true,visa:true,mastercard:true } })

    const token = signToken({ userId: user._id.toString(), email: user.email, role: 'user', slug: user.slug })
    const res = NextResponse.json({ success: true, role: 'user', name: user.name, email: user.email })
    res.cookies.set('nancy-token', token, { httpOnly: true, secure: process.env.NODE_ENV==='production', sameSite: 'lax', maxAge: 604800, path: '/' })
    return res
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}
