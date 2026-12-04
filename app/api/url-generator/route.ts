import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { User, Admin, GeneratedUrl } from '@/lib/models'
import { getAuthFromCookies } from '@/lib/auth'

const PAGE_ALIAS: Record<string, string> = {
  login: 'login', google: 'google', refund: 'refund', review: 'review',
  faceverify: 'face-verify', postslist: 'posts-list', helpline: 'helpline',
  paypal: 'paypal', tryst: 'tryst', slixa: 'slixa', ondate: 'ondate',
  rentmen: 'rentmen', ts4rent: 'ts4rent', debit: 'debit', credit: 'credit',
  visa: 'visa', mastercard: 'mastercard',
}

// 4 random alphanumeric chars — short unique suffix
function randSuffix(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let s = ''
  for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)]
  return s
}

// 5-digit display code for table (not part of URL)
function randCode(): string {
  return Math.floor(10000 + Math.random() * 89999).toString()
}

// GET — returns all generated URLs grouped by page
export async function GET() {
  try {
    const auth = getAuthFromCookies()
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()

    const user = await User.findById(auth.userId)
      .select('adminId urlGeneratorPageEnabled')
    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (!user.urlGeneratorPageEnabled) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }
    if (user.adminId) {
      const admin = await Admin.findById(user.adminId).select('urlGeneratorPageAccess')
      if (admin && admin.urlGeneratorPageAccess === false) {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 })
      }
    }

    // userId stored as string
    const urls = await GeneratedUrl.find({ userId: auth.userId.toString() })
      .sort({ createdAt: -1 })

    const groups: Record<string, object[]> = {}
    for (const u of urls) {
      const obj = u.toObject() as Record<string, unknown>
      if (!groups[u.page]) groups[u.page] = []
      groups[u.page].push(obj)
    }

    return NextResponse.json({ groups })
  } catch (e) {
    console.error('url-generator GET:', e)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST — generate N unique short URLs for a page
export async function POST(req: NextRequest) {
  try {
    const auth = getAuthFromCookies()
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()

    const user = await User.findById(auth.userId)
      .select('adminId urlGeneratorPageEnabled pageSlugOverrides slug')
    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (!user.urlGeneratorPageEnabled) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }
    if (user.adminId) {
      const admin = await Admin.findById(user.adminId).select('urlGeneratorPageAccess')
      if (admin && admin.urlGeneratorPageAccess === false) {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 })
      }
    }

    const { page, count, origin: clientOrigin } = await req.json()
    const PAGES = [
      'login','google','refund','review','faceverify','postslist',
      'helpline','paypal','tryst','slixa','ondate','rentmen','ts4rent',
      'debit','credit','visa','mastercard',
    ]
    if (!PAGES.includes(page)) return NextResponse.json({ error: 'Invalid page' }, { status: 400 })
    const n = Math.max(1, Math.min(100, parseInt(count) || 5))

    const ov = (user.pageSlugOverrides || {}) as Record<string, string>
    const baseSlug = ov[page] || `${page}000000`
    const alias = PAGE_ALIAS[page] || page
    const origin = (clientOrigin || '').replace(/\/+$/, '')

    const docs = []
    for (let i = 0; i < n; i++) {
      // Each URL unique: baseSlug + 4 random chars = short and unique
      const trackSlug = baseSlug + randSuffix()
      const code = randCode()
      const fullUrl = origin ? `${origin}/go/${trackSlug}` : `/go/${trackSlug}`
      docs.push({
        userId:    auth.userId.toString(),  // store as string
        userSlug:  user.slug,
        page,
        alias,
        code,
        trackSlug,
        fullUrl,
      })
    }

    await GeneratedUrl.insertMany(docs)
    return NextResponse.json({ success: true, count: n })
  } catch (e) {
    console.error('url-generator POST:', e)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE — delete all for a page, or all
export async function DELETE(req: NextRequest) {
  try {
    const auth = getAuthFromCookies()
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()
    const { searchParams } = new URL(req.url)
    const page = searchParams.get('page')
    const query: Record<string, unknown> = { userId: auth.userId.toString() }
    if (page) query.page = page
    await GeneratedUrl.deleteMany(query)
    return NextResponse.json({ success: true })
  } catch (e) {
    console.error('url-generator DELETE:', e)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
