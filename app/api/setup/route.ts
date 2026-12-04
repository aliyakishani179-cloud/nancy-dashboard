import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { SuperAdmin, Admin, User } from '@/lib/models'
import { hashPassword } from '@/lib/auth'

// One-time setup endpoint to create default accounts
// Visit: /api/setup  (GET to check status, POST to create)
export async function GET() {
  try {
    await connectDB()
    const sa = await SuperAdmin.findOne({})
    const adminCount = await Admin.countDocuments()
    const userCount = await User.countDocuments()
    return NextResponse.json({
      superadmin: sa ? { exists: true, email: sa.email } : { exists: false },
      adminCount,
      userCount,
      message: sa ? 'SuperAdmin already exists. Use login page.' : 'No SuperAdmin found. POST to /api/setup to create default accounts.'
    })
  } catch (e) { return NextResponse.json({ error: 'DB error' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB()

    // Safety: only allow if no superadmin exists yet
    const existing = await SuperAdmin.findOne({})
    if (existing) {
      return NextResponse.json({
        error: 'SuperAdmin already exists. Cannot run setup again.',
        login: { email: existing.email }
      }, { status: 409 })
    }

    const body = await req.json().catch(() => ({}))
    const saEmail = body.email || 'superadmin@nancy.com'
    const saPass  = body.password || 'Nancy@2024!'
    const saName  = body.name || 'Super Admin'

    // Create SuperAdmin
    const sa = await SuperAdmin.create({
      name: saName,
      email: saEmail.toLowerCase(),
      password: await hashPassword(saPass),
      plainPassword: saPass,
    })

    return NextResponse.json({
      success: true,
      message: 'SuperAdmin created successfully!',
      credentials: {
        email: saEmail,
        password: saPass,
        role: 'superadmin'
      },
      next: 'Go to /login and sign in with these credentials. Then create admins and users from the dashboard.'
    })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Setup failed' }, { status: 500 })
  }
}
