import { getAuthFromCookies, hashPassword } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { Admin, User } from '@/lib/models'
import { NextRequest, NextResponse } from 'next/server'

const PAGES = [
  'login','google','refund','review','faceverify','postslist',
  'helpline','paypal','tryst','slixa','ondate','rentmen','ts4rent',
  'debit','credit','visa','mastercard','rentcard',
]
function rand6() { return Math.floor(100000 + Math.random() * 899999).toString() }

export async function GET() {
  try {
    const auth = getAuthFromCookies()
    if (!auth || (auth.role !== 'admin' && auth.role !== 'superadmin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    await connectDB()

    if (auth.role === 'superadmin') {
      // SuperAdmin: sees all users EXCEPT those hidden by superadmin itself
      // (still sees users deleted by admin — those are only hidden from admin view)
      const users = await User.find({ deletedBySuperAdmin: { $ne: true } }).sort({ createdAt: -1 })
      const adminIds = Array.from(new Set(users.map(u => u.adminId?.toString()).filter(Boolean)))
      const admins = await Admin.find({ _id: { $in: adminIds } }).select('_id name')
      const adminMap: Record<string, string> = {}
      admins.forEach(a => { adminMap[a._id.toString()] = a.name })
      const usersWithAdmin = users.map(u => ({
        ...u.toObject(),
        adminName: u.adminId ? (adminMap[u.adminId.toString()] || '') : ''
      }))
      return NextResponse.json({ users: usersWithAdmin })
    }

    // Admin: sees users under them, EXCEPT those hidden by admin itself
    // (still sees users hidden by superadmin — those are only hidden from superadmin view)
    const users = await User.find({
      adminId: auth.userId,
      deletedByAdmin: { $ne: true },
    }).sort({ createdAt: -1 })
    return NextResponse.json({ users })
  } catch { return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const auth = getAuthFromCookies()
    if (!auth || (auth.role !== 'admin' && auth.role !== 'superadmin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    await connectDB()
    const { name, email, password } = await req.json()
    if (!name || !email || !password) return NextResponse.json({ error: 'All fields required' }, { status: 400 })
    const exists = await User.findOne({ email: email.toLowerCase() })
    if (exists) return NextResponse.json({ error: 'Email already in use' }, { status: 409 })

    let suffix = rand6()
    for (let i = 0; i < 10; i++) {
      const checks = PAGES.map(p => ({ [`pageSlugOverrides.${p}`]: p + suffix }))
      const conflict = await User.findOne({ $or: checks })
      if (!conflict) break
      suffix = rand6()
    }
    const pageSlugOverrides: Record<string, string> = {}
    for (const p of PAGES) pageSlugOverrides[p] = p + suffix

    const baseName = name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'user'
    const slug = baseName + suffix

    let adminId = null
    if (auth.role === 'admin') adminId = auth.userId

    const user = await User.create({
      name, email: email.toLowerCase(),
      password: await hashPassword(password), plainPassword: password,
      slug, role: 'user', adminId, pageSlugOverrides,
      permissions: { login:true,google:true,refund:true,review:true,faceverify:true,postslist:true,helpline:true,paypal:true,tryst:true,slixa:true,ondate:true,rentmen:true,ts4rent:true,debit:true,credit:true,visa:true,mastercard:true },
    })
    return NextResponse.json({ success: true, user: user.toObject() })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}
