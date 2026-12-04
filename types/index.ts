export interface AuthPayload {
  userId: string
  email: string
  role: 'user' | 'admin' | 'superadmin'
  slug?: string
}

export interface ILead {
  _id: string
  userSlug: string
  siteName: string
  email: string
  name: string
  device: string
  userAgent: string
  landingUrl: string
  ip?: string
  page: string
  createdAt: string
}

export interface IUser {
  _id: string
  name: string
  email: string
  slug: string
  urlGeneratorAccess: boolean
  permissions: {
    mega: boolean; google: boolean; refund: boolean
    paypal: boolean; apple: boolean; amazon: boolean
  }
  createdAt: string
}

export interface IAdmin {
  _id: string
  name: string
  email: string
  createdAt: string
}
