import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { User, Admin } from '@/lib/models'
import { getAuthFromCookies } from '@/lib/auth'

const PAGES = [
  'login','google','refund','review','faceverify','postslist',
  'helpline','paypal','tryst','slixa','ondate','rentmen','ts4rent',
  'debit','credit','visa','mastercard','rentcard',
]
const PERM_KEYS = PAGES

function rand6() { return Math.floor(100000 + Math.random() * 899999).toString() }

export async function GET() {
  try {
    const auth = getAuthFromCookies()
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()

    const user = await User.findById(auth.userId)
      .select('slug permissions name pageSlugOverrides adminId urlGeneratorAccess urlGeneratorPageEnabled')
    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    // ── Fetch admin's allowedSitePages & urlGeneratorPageAccess ─
    let adminAllowedSitePages: Record<string, boolean> | null = null
    let urlGeneratorPageAccess = true
    if (user.adminId) {
      const admin = await Admin.findById(user.adminId).select('allowedSitePages urlGeneratorPageAccess')
      if (admin?.allowedSitePages) {
        adminAllowedSitePages = admin.allowedSitePages as Record<string, boolean>
      }
      if (admin && admin.urlGeneratorPageAccess === false) {
        urlGeneratorPageAccess = false
      }
    }

    // ── Effective permissions ──
    const userPerms = (user.permissions || {}) as Record<string, boolean>
    const effectivePermissions: Record<string, boolean> = {}
    for (const permKey of PERM_KEYS) {
      const userAllows  = userPerms[permKey] !== false
      const adminAllows = adminAllowedSitePages ? adminAllowedSitePages[permKey] !== false : true
      effectivePermissions[permKey] = userAllows && adminAllows
    }

    // ── Slug overrides ──
    const ov = (user.pageSlugOverrides || {}) as Record<string, string>
    const overrides: Record<string, string> = {}
    for (const p of PAGES) { if (ov[p]) overrides[p] = ov[p] }

    // Auto-generate missing slugs
    if (PAGES.some(p => !overrides[p])) {
      let suffix = rand6()
      for (let i = 0; i < 10; i++) {
        const checks = PAGES.map(p => ({ [`pageSlugOverrides.${p}`]: p + suffix }))
        const conflict = await User.findOne({ $or: checks, _id: { $ne: auth.userId } })
        if (!conflict) break
        suffix = rand6()
      }
      const setFields: Record<string, string> = {}
      for (const p of PAGES) {
        if (!overrides[p]) {
          overrides[p] = p + suffix
          setFields[`pageSlugOverrides.${p}`] = p + suffix
        }
      }
      await User.findByIdAndUpdate(auth.userId, { $set: setFields })
    }

    return NextResponse.json({
      slug:                    user.slug,
      name:                    user.name,
      permissions:             effectivePermissions,
      pageSlugOverrides:       overrides,
      urlGeneratorAccess:      user.urlGeneratorAccess === true,
      urlGeneratorPageEnabled: urlGeneratorPageAccess && (user.urlGeneratorPageEnabled === true),
      urlGeneratorPageAccess:  urlGeneratorPageAccess && (user.urlGeneratorAccess === true),
    })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = getAuthFromCookies()
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()
    const body = await req.json()

    if (body.page && body.pageSlug !== undefined) {
      if (!PAGES.includes(body.page)) return NextResponse.json({ error: 'Invalid page' }, { status: 400 })
      const clean = body.pageSlug.toLowerCase().replace(/[^a-z0-9-]/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'')
      if (!clean || clean.length < 3) return NextResponse.json({ error: 'Min 3 characters' }, { status: 400 })

      const conflict = await User.findOne({
        $or: PAGES.map(p => ({ [`pageSlugOverrides.${p}`]: clean })),
        _id: { $ne: auth.userId }
      })
      if (conflict) return NextResponse.json({ error: 'Slug already taken' }, { status: 409 })

      const upd: Record<string, string> = {}
      upd[`pageSlugOverrides.${body.page}`] = clean
      await User.findByIdAndUpdate(auth.userId, { $set: upd })
      return NextResponse.json({ success: true, page: body.page, pageSlug: clean })
    }

    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  } catch { return NextResponse.json({ error: 'Server error' }, { status: 500 }) }
}
