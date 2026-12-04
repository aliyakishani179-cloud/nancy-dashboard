import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { Redirect } from '@/lib/models'

// GET /api/redirect/[leadId] — victim's page polls for a redirect command
export async function GET(_req: NextRequest, { params }: { params: { leadId: string } }) {
  try {
    await connectDB()
    const cmd = await Redirect.findOne({
      leadId: params.leadId,
      consumed: false,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 })

    if (!cmd) return NextResponse.json({ cmd: null })

    // Mark consumed immediately so it only fires once
    cmd.consumed = true
    await cmd.save()

    return NextResponse.json({ cmd: { type: cmd.type, url: cmd.url } })
  } catch {
    return NextResponse.json({ cmd: null })
  }
}
