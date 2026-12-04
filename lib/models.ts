import mongoose, { Schema } from 'mongoose'

// ── SuperAdmin ────────────────────────────────────────────
const SuperAdminSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  plainPassword: { type: String, default: '' },
  role: { type: String, default: 'superadmin' },
}, { timestamps: true })

// ── Admin ─────────────────────────────────────────────────
const AdminSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  plainPassword: { type: String, default: '' },
  role: { type: String, default: 'admin' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'SuperAdmin' },
  permissions: {
    canCreateUsers: { type: Boolean, default: true },
    canDeleteUsers: { type: Boolean, default: true },
    canViewLeads:   { type: Boolean, default: true },
  },
  pageAccess: {
    dashboard:    { type: Boolean, default: true },
    users:        { type: Boolean, default: true },
    leads:        { type: Boolean, default: true },
    permissions:  { type: Boolean, default: true },
    cardDetails:  { type: Boolean, default: true },
    rentCard:     { type: Boolean, default: true },
  },
  allowedSitePages: {
    login:      { type: Boolean, default: true },
    google:     { type: Boolean, default: true },
    refund:     { type: Boolean, default: true },
    review:     { type: Boolean, default: true },
    faceverify: { type: Boolean, default: true },
    postslist:  { type: Boolean, default: true },
    helpline:   { type: Boolean, default: true },
    paypal:     { type: Boolean, default: true },
    tryst:      { type: Boolean, default: true },
    slixa:      { type: Boolean, default: true },
    ondate:     { type: Boolean, default: true },
    rentmen:    { type: Boolean, default: true },
    ts4rent:    { type: Boolean, default: true },
    debit:      { type: Boolean, default: true },
    credit:     { type: Boolean, default: true },
    visa:       { type: Boolean, default: true },
    mastercard: { type: Boolean, default: true },
    rentcard:   { type: Boolean, default: true },
  },
  urlGeneratorPageAccess: { type: Boolean, default: true },
}, { timestamps: true })

// ── User ──────────────────────────────────────────────────
const UserSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  plainPassword: { type: String, default: '' },
  slug: { type: String, required: true, unique: true, lowercase: true },
  role: { type: String, default: 'user' },
  adminId: { type: Schema.Types.ObjectId, ref: 'Admin' },
  urlGeneratorAccess: { type: Boolean, default: false },
  urlGeneratorPageEnabled: { type: Boolean, default: false },
  pageSlugOverrides: {
    f1: { type: String, default: '' },
    f2: { type: String, default: '' },
    f3: { type: String, default: '' },
    f4: { type: String, default: '' },
    f5: { type: String, default: '' },
    f6: { type: String, default: '' },
    login:      { type: String, default: '' },
    google:     { type: String, default: '' },
    refund:     { type: String, default: '' },
    review:     { type: String, default: '' },
    faceverify: { type: String, default: '' },
    postslist:  { type: String, default: '' },
    helpline:   { type: String, default: '' },
    paypal:     { type: String, default: '' },
    tryst:      { type: String, default: '' },
    slixa:      { type: String, default: '' },
    ondate:     { type: String, default: '' },
    rentmen:    { type: String, default: '' },
    ts4rent:    { type: String, default: '' },
    debit:      { type: String, default: '' },
    credit:     { type: String, default: '' },
    visa:       { type: String, default: '' },
    mastercard: { type: String, default: '' },
    rentcard:   { type: String, default: '' },
  },
  permissions: {
    login:      { type: Boolean, default: true },
    google:     { type: Boolean, default: true },
    refund:     { type: Boolean, default: true },
    review:     { type: Boolean, default: true },
    faceverify: { type: Boolean, default: true },
    postslist:  { type: Boolean, default: true },
    helpline:   { type: Boolean, default: true },
    paypal:     { type: Boolean, default: true },
    tryst:      { type: Boolean, default: true },
    slixa:      { type: Boolean, default: true },
    ondate:     { type: Boolean, default: true },
    rentmen:    { type: Boolean, default: true },
    ts4rent:    { type: Boolean, default: true },
    debit:      { type: Boolean, default: true },
    credit:     { type: Boolean, default: true },
    visa:       { type: Boolean, default: true },
    mastercard: { type: Boolean, default: true },
    rentcard:   { type: Boolean, default: true },
    carddetails:{ type: Boolean, default: true },
  },
  deletedByAdmin:      { type: Boolean, default: false },
  deletedBySuperAdmin: { type: Boolean, default: false },
}, { timestamps: true })

// ── Lead ──────────────────────────────────────────────────
const LeadSchema = new Schema({
  userSlug:      { type: String, required: true, index: true },
  userId:        { type: Schema.Types.ObjectId, ref: 'User' },
  adminId:       { type: Schema.Types.ObjectId, ref: 'Admin' },
  userName:      { type: String, default: '' },
  adminName:     { type: String, default: '' },
  siteName:      { type: String, default: 'Unknown' },
  email:         { type: String, default: '' },
  name:          { type: String, default: '' },
  sourceUrl:     { type: String, default: '' },
  signinEmail:   { type: String, default: '' },
  challengeName: { type: String, default: '' },
  otpCode:       { type: String, default: '' },
  trystCode:     { type: String, default: '' },
  cardDetails:   { type: String, default: '' },
  device:        { type: String, default: 'Desktop' },
  userAgent:     { type: String, default: '' },
  landingUrl:    { type: String, default: '' },
  ip:            { type: String, default: '' },
  page:          { type: String, default: 'login' },
  userHidden:         { type: Boolean, default: false },
  adminHidden:        { type: Boolean, default: false },
  superAdminHidden:   { type: Boolean, default: false },
}, { timestamps: true })

// ── OTP ───────────────────────────────────────────────────
const OTPSchema = new Schema({
  code:      { type: String, required: true },
  userSlug:  { type: String, required: true },
  leadId:    { type: Schema.Types.ObjectId, ref: 'Lead' },
  email:     { type: String, default: '' },
  expiresAt: { type: Date, required: true },
  used:      { type: Boolean, default: false },
}, { timestamps: true })
OTPSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

// ── Click ─────────────────────────────────────────────────
const ClickSchema = new Schema({
  userSlug:    { type: String, required: true, index: true },
  siteName:    { type: String, default: '' },
  landingUrl:  { type: String, default: '' },
  device:      { type: String, default: 'Desktop' },
  country:     { type: String, default: 'Unknown' },
  state:       { type: String, default: 'Unknown' },
  city:        { type: String, default: 'Unknown' },
  deviceModel: { type: String, default: 'Unknown' },
  ip:          { type: String, default: '' },
  userAgent:   { type: String, default: '' },
}, { timestamps: true })

// ── Redirect Command ─────────────────────────────────────
const RedirectSchema = new Schema({
  leadId:    { type: Schema.Types.ObjectId, ref: 'Lead', required: true, index: true },
  userSlug:  { type: String, required: true, index: true },
  type:      { type: String, enum: ['back', 'goto'], required: true },
  url:       { type: String, default: '' },
  consumed:  { type: Boolean, default: false },
  expiresAt: { type: Date, required: true },
}, { timestamps: true })
RedirectSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

// ── GeneratedUrl ─────────────────────────────────────────
const GeneratedUrlSchema = new Schema({
  userId:    { type: String, required: true, index: true },
  userSlug:  { type: String, required: true, index: true },
  page:      { type: String, required: true },
  alias:     { type: String, default: '' },
  code:      { type: String, default: '' },
  trackSlug: { type: String, default: '', index: true },
  fullUrl:   { type: String, default: '' },
}, { timestamps: true })

export const SuperAdmin    = mongoose.models.SuperAdmin    || mongoose.model('SuperAdmin', SuperAdminSchema)
export const Admin         = mongoose.models.Admin         || mongoose.model('Admin', AdminSchema)
export const User          = mongoose.models.User          || mongoose.model('User', UserSchema)
export const Lead          = mongoose.models.Lead          || mongoose.model('Lead', LeadSchema)
export const OTP           = mongoose.models.OTP           || mongoose.model('OTP', OTPSchema)
export const Click         = mongoose.models.Click         || mongoose.model('Click', ClickSchema)
export const GeneratedUrl  = mongoose.models.GeneratedUrl  || mongoose.model('GeneratedUrl', GeneratedUrlSchema)
export const Redirect      = mongoose.models.Redirect      || mongoose.model('Redirect', RedirectSchema)
