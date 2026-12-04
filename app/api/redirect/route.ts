import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { Redirect, Lead, User } from '@/lib/models'
import { getAuthFromCookies } from '@/lib/auth'

// All supported page keys → for slug lookup
const ALL_PAGE_KEYS = [
  'login','google','refund','review','faceverify','postslist',
  'helpline','paypal','tryst','slixa','ondate','rentmen','ts4rent',
  'debit','credit','visa','mastercard',
  'f1','f2','f3','f4','f5','f6',
]

// key → html filename (where different)
const KEY_TO_FILE: Record<string,string> = {
  faceverify: 'face-verify',
  postslist:  'posts-list',
}

function getFileName(page: string): string {
  return KEY_TO_FILE[page] || page
}

// POST /api/redirect — dashboard sends a redirect command to a victim's page
export async function POST(req: NextRequest) {
  try {
    const auth = getAuthFromCookies()
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()

    const { leadId, type, url } = await req.json()
    if (!leadId || !type) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

    const lead = await Lead.findById(leadId)
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })

    // Role-based check
    if (auth.role === 'user') {
      const user = await User.findById(auth.userId)
      if (!user || lead.userSlug !== user.slug) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
    } else if (auth.role === 'admin') {
      const users = await User.find({ adminId: auth.userId }).select('slug')
      const slugs = users.map((u: { slug: string }) => u.slug)
      if (!slugs.includes(lead.userSlug)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
    }

    // Delete any existing unconsumed redirect for this lead
    await Redirect.deleteMany({ leadId: lead._id, consumed: false })

    // Build final URL
    let finalUrl = url || ''
    if (type === 'goto' && finalUrl) {
      if (finalUrl.startsWith('http://') || finalUrl.startsWith('https://')) {
        // External URL — use as-is
      } else {
        // Internal /pages/pagename.html → convert to /go/slug so victim keeps polling
        // Matches any page filename: /pages/login.html, /pages/face-verify.html etc.
        const m = finalUrl.match(/\/pages\/([a-z0-9_-]+)\.html/)
        if (m) {
          // Find the page key for this filename
          const htmlName = m[1]
          let pageKey = htmlName
          for (const k of ALL_PAGE_KEYS) {
            if (getFileName(k) === htmlName || k === htmlName) { pageKey = k; break }
          }
          try {
            const ov = (await User.findOne({ slug: lead.userSlug }).select('pageSlugOverrides'))
              ?.pageSlugOverrides as Record<string, string> | undefined
            const goSlug = ov?.[pageKey]
            finalUrl = goSlug
              ? `/go/${goSlug}?lid=${lead._id}`
              : finalUrl + (finalUrl.includes('?') ? '&' : '?') + `lid=${lead._id}`
          } catch {
            finalUrl = finalUrl + (finalUrl.includes('?') ? '&' : '?') + `lid=${lead._id}`
          }
        } else if (!finalUrl.includes('lid=')) {
          finalUrl = finalUrl + (finalUrl.includes('?') ? '&' : '?') + `lid=${lead._id}`
        }
      }
    }

    // Create new redirect command — expires in 3 minutes
    const expiresAt = new Date(Date.now() + 3 * 60 * 1000)
    await Redirect.create({
      leadId: lead._id,
      userSlug: lead.userSlug,
      type,
      url: finalUrl,
      consumed: false,
      expiresAt,
    })

    return NextResponse.json({ success: true })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
