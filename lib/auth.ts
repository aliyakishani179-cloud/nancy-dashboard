import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { cookies } from 'next/headers'
import { AuthPayload } from '@/types'

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-me-32chars!!'

export const hashPassword = (p: string) => bcrypt.hash(p, 12)
export const comparePassword = (p: string, h: string) => bcrypt.compare(p, h)
export const signToken = (payload: AuthPayload) => jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' })
export const verifyToken = (token: string): AuthPayload | null => {
  try { return jwt.verify(token, JWT_SECRET) as AuthPayload } catch { return null }
}
export const generateOTPCode = () => Math.floor(100000 + Math.random() * 900000).toString()

export function getAuthFromCookies(): AuthPayload | null {
  try {
    const token = cookies().get('nancy-token')?.value
    if (!token) return null
    return verifyToken(token)
  } catch { return null }
}
