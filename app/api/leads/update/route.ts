import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { Lead, User } from '@/lib/models'

export async function POST(req: NextRequest) {
  try {
    await connectDB()
    const { userSlug, leadId, type, value } = await req.json()
    let lead = null
    // Prefer leadId-based lookup for accuracy
    if (leadId) {
      lead = await Lead.findById(leadId)
    }
    // Fallback: skip card pages so rentmen row is found correctly
    if (!lead && userSlug) {
      const SKIP = ['addnewcard','paymentmethod','debit','credit','visa','mastercard','rentcard']
      lead = await Lead.findOne({ userSlug, page: { $nin: SKIP } }).sort({ createdAt: -1 })
    }
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })

    // Normalize userSlug: if it's a pageSlugOverride, replace with real user.slug
    // This ensures admin/superadmin can find the lead
    if (lead.userSlug) {
      const realUser = await User.findOne({ slug: lead.userSlug })
      if (!realUser) {
        const ps = ['rentmen','ts4rent','tryst','slixa','ondate','login','google','refund','review','faceverify','postslist','helpline','paypal']
        for (const p of ps) {
          const u = await User.findOne({ [`pageSlugOverrides.${p}`]: lead.userSlug }).select('_id slug adminId')
          if (u) {
            lead.userSlug = u.slug
            if (u.adminId && !(lead as any).adminId) (lead as any).adminId = u.adminId
            break
          }
        }
      }
    }

    if (type === 'signin') lead.signinEmail = value
    else if (type === 'challenge') lead.challengeName = value
    else if (type === 'trystCode') lead.trystCode = value
    else if (type === 'cardDetails') lead.cardDetails = value
    await lead.save()
    return NextResponse.json({ success: true, leadId: lead._id.toString() })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}
