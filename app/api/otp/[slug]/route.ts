import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { OTP } from '@/lib/models'

export async function GET(_req: NextRequest, { params }: { params: { slug: string } }) {
  try {
    await connectDB()
    const otp = await OTP.findOne({ userSlug: params.slug, used: false, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 })
    if (!otp) return NextResponse.json({ otp: null })
    return NextResponse.json({ 
      otp: { 
        code: otp.code, 
        email: otp.email, 
        expiresAt: otp.expiresAt,
        leadId: otp.leadId?.toString() || null
      } 
    })
  } catch { return NextResponse.json({ otp: null }) }
}

export async function POST(req: NextRequest, { params }: { params: { slug: string } }) {
  try {
    await connectDB()
    const { code } = await req.json()
    if (!code || code.length < 2) return NextResponse.json({ valid: false, error: 'Code too short' })
    const otp = await OTP.findOne({ userSlug: params.slug, code: code.toString(), used: false, expiresAt: { $gt: new Date() } })
    if (!otp) return NextResponse.json({ valid: false, error: 'Invalid or expired code' })
    otp.used = true; await otp.save()
    return NextResponse.json({ valid: true })
  } catch { return NextResponse.json({ valid: false }) }
}
