import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { OTP, Lead, User } from '@/lib/models'
import { getAuthFromCookies } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const auth = getAuthFromCookies()
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()
    const { leadId, customCode } = await req.json()
    const lead = await Lead.findById(leadId)
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    const user = await User.findById(auth.userId)
    const userSlug = user?.slug || lead.userSlug
    // Delete all previous unused OTPs for this slug
    await OTP.deleteMany({ userSlug })
    // Accept 2 to 6 digit code
    const code = (customCode && customCode.length >= 2 && customCode.length <= 6)
      ? customCode.toString()
      : Math.floor(100000 + Math.random() * 900000).toString()
    // Expire in 1 minute
    const expiresAt = new Date(Date.now() + 60000)
    await OTP.create({ code, userSlug, leadId: lead._id, email: lead.email, expiresAt })
    // Save OTP code to lead record
    await Lead.findByIdAndUpdate(lead._id, { otpCode: code })
    return NextResponse.json({ success: true, code })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}
