import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Nancy Dashboard',
  description: 'SaaS Lead Tracking Platform v2.0',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
