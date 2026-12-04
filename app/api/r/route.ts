import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { User } from '@/lib/models'

const ALL_PAGES = [
  'login','google','refund','review','faceverify','postslist',
  'helpline','paypal','tryst','slixa','ondate','rentmen','ts4rent',
  'debit','credit','visa','mastercard',
  'f1','f2','f3','f4','f5','f6', // legacy
]

const KEY_TO_FILE: Record<string,string> = {
  faceverify: 'face-verify',
  postslist:  'posts-list',
}

function getFileName(page: string): string {
  return KEY_TO_FILE[page] || page
}

// Short URL: /api/r?u=slug&p=login
// Also supports per-page slug: /api/r?s=loginshop
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const slugParam     = searchParams.get('u') || ''
    const pageParam     = searchParams.get('p') || 'login'
    const pageSlugParam = searchParams.get('s') || ''

    await connectDB()

    let user = null
    let targetPage = ALL_PAGES.includes(pageParam) ? pageParam : 'login'

    if (pageSlugParam) {
      for (const p of ALL_PAGES) {
        const u = await User.findOne({ [`pageSlugOverrides.${p}`]: pageSlugParam.toLowerCase() }).select('slug pageSlugOverrides')
        if (u) { user = u; targetPage = p; break }
      }
      if (!user) {
        user = await User.findOne({ slug: pageSlugParam.toLowerCase() }).select('slug')
      }
    } else if (slugParam) {
      user = await User.findOne({ slug: slugParam.toLowerCase() }).select('slug')
    }

    if (!user) return NextResponse.redirect(new URL('/login', req.url))

    const fileName = getFileName(targetPage)
    return NextResponse.redirect(new URL(`/pages/${fileName}.html?u=${user.slug}`, req.url))
  } catch {
    return NextResponse.redirect(new URL('/', req.url))
  }
}
