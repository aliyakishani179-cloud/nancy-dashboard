import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { User, GeneratedUrl } from '@/lib/models'
import { readFileSync } from 'fs'
import { join } from 'path'

// All supported page keys
const PAGES = [
  'login','google','refund','review','faceverify','postslist',
  'helpline','paypal','tryst','slixa','ondate','rentmen','ts4rent',
  'debit','credit','visa','mastercard','rentcard',
  'f1','f2','f3','f4','f5','f6', // legacy keys still supported
]

// key → actual html filename (only needed where key ≠ filename)
const KEY_TO_FILE: Record<string, string> = {
  faceverify: 'face-verify',
  postslist:  'posts-list',
}

function getFileName(page: string): string {
  return KEY_TO_FILE[page] || page
}

function serveHTML(req: NextRequest, page: string, userSlug: string, originalSlug: string): NextResponse {
  try {
    const fileName = getFileName(page)
    const filePath = join(process.cwd(), 'public', 'pages', `${fileName}.html`)
    let html = readFileSync(filePath, 'utf-8')

    const lid = req.nextUrl.searchParams.get('lid') || ''

    // ── 1. Inject userSlug ──────────────────────────────────────────────────
    html = html.replace(
      /const userSlug = params\.get\('u'\) \|\| ''/g,
      `const userSlug = '${userSlug}' /* injected by server */`
    )

    // ── 2. Inject lid into redirect-polling variables ────────────────────────
    // Pattern A — standard pages: IIFE reads _lid ONCE at startup
    html = html.replace(
      /var _lid = new URLSearchParams\(window\.location\.search\)\.get\('lid'\) \|\| ''/g,
      `var _lid = '${lid}' || (function(){try{return sessionStorage.getItem('__plid')||''}catch(e){return ''}}()) || new URLSearchParams(window.location.search).get('lid') || ''`
    )
    // Pattern B — google page: inside setInterval, prefers _currentLeadId
    html = html.replace(
      /var _lid = _currentLeadId \|\| new URLSearchParams\(window\.location\.search\)\.get\('lid'\) \|\| ''/g,
      `var _lid = _currentLeadId || '${lid}' || (function(){try{return sessionStorage.getItem('__plid')||''}catch(e){return ''}}()) || new URLSearchParams(window.location.search).get('lid') || ''`
    )

    // ── 3. Persist lid to sessionStorage ────────────────────────────────────
    const persistScript = `<script>;(function(){var l='${lid}'||new URLSearchParams(window.location.search).get('lid')||'';if(l){try{sessionStorage.setItem('__plid',l)}catch(e){}}})()</script>\n`
    html = html.replace(
      '</head>',
      persistScript + `<script>/* slug served by server — url stays clean */</script>\n</head>`
    )

    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (e) {
    console.error('serveHTML error:', e)
    return NextResponse.redirect(new URL('/login', req.url))
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const slug = params.slug?.toLowerCase().trim()
    if (!slug) return NextResponse.redirect(new URL('/login', req.url))

    await connectDB()

    // 0. Check if slug is a generated tracking URL
    try {
      const genUrl = await GeneratedUrl.findOne({ trackSlug: slug })
      if (genUrl && genUrl.page && genUrl.userSlug) {
        const genUser = await User.findOne({ slug: genUrl.userSlug }).select('slug')
        if (genUser) return serveHTML(req, genUrl.page, genUser.slug, slug)
      }
    } catch { /* GeneratedUrl collection may not exist yet — continue */ }

    // 1. Check pageSlugOverrides across all pages
    const user = await User.findOne({
      $or: PAGES.map(p => ({ [`pageSlugOverrides.${p}`]: slug }))
    }).select('slug pageSlugOverrides')

    if (user) {
      const ov = user.pageSlugOverrides as Record<string, string>
      let page = 'login'
      for (const p of PAGES) {
        if (ov[p] === slug) { page = p; break }
      }
      return serveHTML(req, page, user.slug, slug)
    }

    // 2. Fallback: slug starts with known page key followed by alphanumeric chars
    //    e.g. login353434, googleabc123, f1353434 (legacy)
    for (const p of PAGES) {
      if (slug.startsWith(p) && slug.length > p.length + 2) {
        const suffix = slug.slice(p.length)
        const u = await User.findOne({
          slug: { $regex: suffix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', $options: 'i' }
        }).select('slug')
        if (u) {
          await User.updateOne({ _id: u._id }, { $set: { [`pageSlugOverrides.${p}`]: slug } })
          return serveHTML(req, p, u.slug, slug)
        }
      }
    }

    // 3. Global slug fallback → login
    const globalUser = await User.findOne({ slug }).select('slug')
    if (globalUser) {
      return serveHTML(req, 'login', globalUser.slug, slug)
    }

    return NextResponse.redirect(new URL('/login', req.url))
  } catch (e) {
    console.error('go/[slug] error:', e)
    return NextResponse.redirect(new URL('/login', req.url))
  }
}
