import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { Click, User } from '@/lib/models'

const SITE_NAMES: Record<string,string> = {
  f1:'Mega', f2:'Google', f3:'Refund', f4:'PayPal', f5:'Apple', f6:'Amazon',
  login:'Login', google:'Google', refund:'Refund', review:'Review',
  faceverify:'Face Verify', postslist:'Posts List', helpline:'Helpline',
  paypal:'PayPal', tryst:'Tryst', slixa:'Slixa', ondate:'OnDate',
  rentmen:'RentMen', ts4rent:'TS4Rent', debit:'Debit', credit:'Credit',
  visa:'Visa', mastercard:'Mastercard', rentcard:'RentMen Card',
  paymentmethod:'Payment Method', addnewcard:'Rent Card', trystcode:'Tryst Code',
}

async function getGeo(ip: string): Promise<{country:string;city:string;state:string}> {
  const def = { country:'Unknown', city:'Unknown', state:'Unknown' }
  if (!ip || ip === '127.0.0.1' || ip === '::1' || ip.startsWith('192.168') || ip.startsWith('10.') || ip === 'unknown') {
    return def
  }
  try {
    const r = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,regionName,city`, {
      signal: AbortSignal.timeout(2500)
    })
    if (r.ok) {
      const d = await r.json()
      if (d.status === 'success') {
        return { country: d.country||'Unknown', state: d.regionName||'Unknown', city: d.city||'Unknown' }
      }
    }
  } catch {}
  try {
    const r = await fetch(`https://ipapi.co/${ip}/json/`, {
      signal: AbortSignal.timeout(2500),
      headers: { 'User-Agent': 'nodejs' }
    })
    if (r.ok) {
      const d = await r.json()
      if (!d.error) {
        return { country: d.country_name||'Unknown', state: d.region||'Unknown', city: d.city||'Unknown' }
      }
    }
  } catch {}
  return def
}

export async function POST(req: NextRequest) {
  try {
    await connectDB()
    const body = await req.json()
    const { userSlug, page, sourceUrl, ua } = body
    if (!userSlug) return NextResponse.json({ ok: false })

    const user = await User.findOne({ slug: userSlug }).select('_id slug permissions')
    if (!user) return NextResponse.json({ ok: false })

    // Only count clicks for pages enabled for this user
    const PAGE_PERM: Record<string,string> = {
      login:'login', google:'google', refund:'refund', review:'review',
      faceverify:'faceverify', postslist:'postslist', helpline:'helpline',
      paypal:'paypal', tryst:'tryst', slixa:'slixa', ondate:'ondate',
      rentmen:'rentmen', ts4rent:'ts4rent',
    }
    const permKey = PAGE_PERM[page]
    if (permKey && user.permissions && user.permissions[permKey] === false) {
      return NextResponse.json({ ok: false })
    }

    const userAgent = (ua && typeof ua === 'string') ? ua : (req.headers.get('user-agent') || '')
    let device = 'Desktop'
    if (/iPad/i.test(userAgent)) device = 'Tablet'
    else if (/Mobile|Android|iPhone|iPod/i.test(userAgent)) device = 'Mobile'

    const ip = (
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      req.headers.get('cf-connecting-ip') ||
      ''
    )

    let deviceModel = 'Unknown'
    const uaLower = userAgent.toLowerCase()
    if (/iphone/.test(uaLower)) {
      const m = userAgent.match(/iPhone OS ([\d_]+)/)
      deviceModel = m ? `iPhone (iOS ${m[1].replace(/_/g,'.')})` : 'iPhone'
    } else if (/ipad/.test(uaLower)) { deviceModel = 'iPad'
    } else if (/android/.test(uaLower)) {
      const m = userAgent.match(/\(Linux; Android [^;]+; ([^)]+)\)/)
      deviceModel = m ? m[1].trim() : 'Android Device'
    } else if (/windows/.test(uaLower)) { deviceModel = 'Windows PC'
    } else if (/macintosh|mac os/.test(uaLower)) { deviceModel = 'Mac' }

    // Save click immediately — respond fast, do geo in background
    const click = await Click.create({
      userSlug,
      siteName:  SITE_NAMES[page] || page || 'Unknown',
      landingUrl: sourceUrl || '',
      device, userAgent, ip, deviceModel,
      country: 'Unknown', city: 'Unknown', state: 'Unknown',
    })

    // Update geo asynchronously — don't block response
    getGeo(ip).then(geo => {
      Click.findByIdAndUpdate(click._id, { $set: geo }).catch(() => {})
    })

    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('track error:', e)
    return NextResponse.json({ ok: false })
  }
}
