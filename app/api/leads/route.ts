import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { Lead, User, Click, Admin } from '@/lib/models'
import { getAuthFromCookies } from '@/lib/auth'

const SITE_NAMES: Record<string, string> = {
  f1: 'Mega', f2: 'Google', f3: 'Refund', f4: 'PayPal', f5: 'Apple', f6: 'Amazon',
  login: 'Login', google: 'Google', refund: 'Refund', review: 'Review',
  faceverify: 'Face Verify', postslist: 'Posts List', helpline: 'Helpline',
  paypal: 'PayPal', tryst: 'Tryst', slixa: 'Slixa', ondate: 'OnDate',
  rentmen: 'RentMen', ts4rent: 'TS4Rent', debit: 'Debit', credit: 'Credit',
  visa: 'Visa', mastercard: 'Mastercard', rentcard: 'RentMen Card',
  paymentmethod: 'Payment Method', addnewcard: 'Rent Card', trystcode: 'Tryst Code',
}

export async function GET() {
  try {
    const auth = getAuthFromCookies()
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()
    let leads

    if (auth.role === 'superadmin') {
      // SuperAdmin: sees all leads EXCEPT those hidden by superadmin itself
      // (still sees user-hidden and admin-hidden leads)
      leads = await Lead.find({ superAdminHidden: { $ne: true } }).sort({ createdAt: -1 }).limit(2000)

    } else if (auth.role === 'admin') {
      // Admin: find leads by adminId OR by userSlug of admin's users
      const allUsers = await User.find({ deletedByAdmin: { $ne: true } })
      const mySlugs = allUsers.filter((u: any) => u.adminId && u.adminId.toString() === auth.userId).map((u: any) => u.slug)
      const allLeads = await Lead.find({ adminHidden: { $ne: true } }).sort({ createdAt: -1 })
      leads = allLeads.filter((l: any) =>
        (l.adminId && l.adminId.toString() === auth.userId) || mySlugs.includes(l.userSlug)
      )

    } else {
      // User: sees their own leads EXCEPT those hidden by themselves
      // (still sees superadmin-hidden and admin-hidden leads)
      const user = await User.findById(auth.userId)
      if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      leads = await Lead.find({ userSlug: user.slug, userHidden: { $ne: true } }).sort({ createdAt: -1 })
    }

    return NextResponse.json({ leads })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB()
    const body = await req.json()
    const { userSlug, page, email, name, device, ua, sourceUrl } = body
    if (!userSlug) return NextResponse.json({ error: 'userSlug required' }, { status: 400 })

    let user = await User.findOne({ slug: userSlug })
    if (!user) {
      const ps = ['login','google','refund','review','faceverify','postslist','helpline','paypal','tryst','slixa','ondate','rentmen','ts4rent','debit','credit','visa','mastercard','rentcard']
      for (const p of ps) {
        user = await User.findOne({ [`pageSlugOverrides.${p}`]: userSlug })
        if (user) break
      }
    }
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

    let adminName = ''
    if (user.adminId) {
      const admin = await Admin.findById(user.adminId).select('name')
      if (admin) { adminName = admin.name }
    }

    const userAgent = (ua && typeof ua === 'string') ? ua : (req.headers.get('user-agent') || '')
    let dev = 'Desktop'
    if (/iPad/i.test(userAgent)) { dev = 'Tablet' }
    else if (/Mobile|Android|iPhone|iPod/i.test(userAgent)) { dev = 'Mobile' }

    const referer = req.headers.get('referer') || ''

    const lead = await Lead.create({
      userSlug:  user.slug,
      userId:    user._id,
      adminId:   user.adminId || null,
      userName:  user.name,
      adminName,
      siteName:  SITE_NAMES[page] || page || 'Unknown',
      email:     email || '',
      name:      name || '',
      sourceUrl: sourceUrl || referer,
      landingUrl: referer,
      ip:        req.headers.get('x-forwarded-for') || '',
      device:    dev,
      userAgent,
      page:      page || 'f1',
    })

    await Click.create({
      userSlug:  user.slug,
      siteName:  SITE_NAMES[page] || page || 'Unknown',
      landingUrl: referer,
      device:    dev,
      userAgent,
      ip:        req.headers.get('x-forwarded-for') || '',
    })

    return NextResponse.json({ success: true, leadId: lead._id })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}
