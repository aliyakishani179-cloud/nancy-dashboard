// scripts/seed.js — Run: node scripts/seed.js
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
require('dotenv').config({ path: '.env.local' })

const MONGODB_URI = process.env.MONGODB_URI
if (!MONGODB_URI) { console.error('❌ MONGODB_URI not found'); process.exit(1) }

const SuperAdminSchema = new mongoose.Schema({
  name:String, email:String, password:String, plainPassword:{type:String,default:''},
  role:{type:String,default:'superadmin'}
},{timestamps:true})

const AdminSchema = new mongoose.Schema({
  name:String, email:String, password:String, plainPassword:{type:String,default:''},
  role:{type:String,default:'admin'}, createdBy:mongoose.Schema.Types.ObjectId
},{timestamps:true})

const UserSchema = new mongoose.Schema({
  name:String, email:String, password:String, plainPassword:{type:String,default:''}, slug:String,
  role:{type:String,default:'user'}, adminId:mongoose.Schema.Types.ObjectId,
  urlGeneratorAccess:{type:Boolean,default:false},
  pageSlugOverrides:{f1:{type:String,default:''},f2:{type:String,default:''},f3:{type:String,default:''},f4:{type:String,default:''},f5:{type:String,default:''},f6:{type:String,default:''}},
  permissions:{login:{type:Boolean,default:true},google:{type:Boolean,default:true},refund:{type:Boolean,default:true},review:{type:Boolean,default:true},faceverify:{type:Boolean,default:true},postslist:{type:Boolean,default:true},helpline:{type:Boolean,default:true},paypal:{type:Boolean,default:true},tryst:{type:Boolean,default:true},slixa:{type:Boolean,default:true},ondate:{type:Boolean,default:true},rentmen:{type:Boolean,default:true},ts4rent:{type:Boolean,default:true},debit:{type:Boolean,default:true},credit:{type:Boolean,default:true},visa:{type:Boolean,default:true},mastercard:{type:Boolean,default:true}}
},{timestamps:true})

function rand6(){ return Math.floor(100000+Math.random()*899999).toString() }

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI)
    console.log('✅ Connected to MongoDB')
    const SuperAdmin = mongoose.models.SuperAdmin || mongoose.model('SuperAdmin', SuperAdminSchema)
    const Admin = mongoose.models.Admin || mongoose.model('Admin', AdminSchema)
    const User = mongoose.models.User || mongoose.model('User', UserSchema)

    // SuperAdmin
    const saEmail='superadmin@nancy.com', saPass='Nancy@2024!'
    const existsSA = await SuperAdmin.findOne({email:saEmail})
    if (!existsSA) {
      await SuperAdmin.create({name:'Super Admin',email:saEmail,password:await bcrypt.hash(saPass,12),plainPassword:saPass})
      console.log('✅ SuperAdmin created:', saEmail, '/', saPass)
    } else {
      await SuperAdmin.updateOne({email:saEmail},{$set:{password:await bcrypt.hash(saPass,12),plainPassword:saPass}})
      console.log('ℹ️  SuperAdmin:', saEmail)
    }

    // Admin
    const sa = await SuperAdmin.findOne({email:saEmail})
    const adminEmail='admin@nancy.com', adminPass='Admin@2024!'
    const existsA = await Admin.findOne({email:adminEmail})
    if (!existsA) {
      await Admin.create({name:'Demo Admin',email:adminEmail,password:await bcrypt.hash(adminPass,12),plainPassword:adminPass,createdBy:sa._id})
      console.log('✅ Admin created:', adminEmail, '/', adminPass)
    } else {
      await Admin.updateOne({email:adminEmail},{$set:{password:await bcrypt.hash(adminPass,12),plainPassword:adminPass}})
      console.log('ℹ️  Admin:', adminEmail)
    }

    // User — with f1XXXXXX per-page slugs
    const admin = await Admin.findOne({email:adminEmail})
    const userEmail='user@nancy.com', userPass='User@2024!'
    const suffix = rand6()
    const pageSlugOverrides = {f1:'f1'+suffix,f2:'f2'+suffix,f3:'f3'+suffix,f4:'f4'+suffix,f5:'f5'+suffix,f6:'f6'+suffix}
    const existsU = await User.findOne({email:userEmail})
    if (!existsU) {
      await User.create({
        name:'Demo User',email:userEmail,
        password:await bcrypt.hash(userPass,12),plainPassword:userPass,
        slug:'demouser'+suffix,role:'user',adminId:admin._id,
        urlGeneratorAccess:true,pageSlugOverrides,
        permissions:{login:true,google:true,refund:true,review:true,faceverify:true,postslist:true,helpline:true,paypal:true,tryst:true,slixa:true,ondate:true,rentmen:true,ts4rent:true,debit:true,credit:true,visa:true,mastercard:true}
      })
      console.log('✅ User created:', userEmail, '/', userPass)
    } else {
      if (!existsU.pageSlugOverrides || !existsU.pageSlugOverrides.f1) {
        await User.updateOne({email:userEmail},{$set:{pageSlugOverrides}})
        console.log('ℹ️  User: page slugs added')
      } else { console.log('ℹ️  User:', userEmail) }
    }

    const user = await User.findOne({email:userEmail})
    const ov = user?.pageSlugOverrides || {}
    console.log('\n🎉 Seed complete!')
    console.log('══════════════════════════════════════════')
    console.log('  SuperAdmin → superadmin@nancy.com / Nancy@2024!')
    console.log('  Admin      → admin@nancy.com      / Admin@2024!')
    console.log('  User       → user@nancy.com       / User@2024!')
    console.log('──────────────────────────────────────────')
    console.log('  Page URLs (add your domain before /go/):')
    console.log('  Mega   → /go/'+(ov.f1||'f1xxxxxx'))
    console.log('  Google → /go/'+(ov.f2||'f2xxxxxx'))
    console.log('  Refund → /go/'+(ov.f3||'f3xxxxxx'))
    console.log('  PayPal → /go/'+(ov.f4||'f4xxxxxx'))
    console.log('  Apple  → /go/'+(ov.f5||'f5xxxxxx'))
    console.log('  Amazon → /go/'+(ov.f6||'f6xxxxxx'))
    console.log('══════════════════════════════════════════')
    process.exit(0)
  } catch(e){ console.error('❌ Error:', e); process.exit(1) }
}
seed()
