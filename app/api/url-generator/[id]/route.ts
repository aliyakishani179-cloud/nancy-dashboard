import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { GeneratedUrl } from '@/lib/models'
import { getAuthFromCookies } from '@/lib/auth'

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = getAuthFromCookies()
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()
    await GeneratedUrl.findOneAndDelete({
      _id: params.id,
      userId: auth.userId.toString(),
    })
    return NextResponse.json({ success: true })
  } catch (e) {
    console.error('url-generator [id] DELETE:', e)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
