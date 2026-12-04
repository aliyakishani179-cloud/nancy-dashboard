import mongoose from 'mongoose'

declare global { var _mongooseConn: typeof mongoose | null; var _mongoosePromise: Promise<typeof mongoose> | null }

let cached = { conn: global._mongooseConn || null, promise: global._mongoosePromise || null }

export async function connectDB() {
  if (cached.conn) return cached.conn
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('MONGODB_URI is not defined in .env.local')
  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, { bufferCommands: false })
  }
  try { cached.conn = await cached.promise }
  catch (e) { cached.promise = null; throw e }
  return cached.conn
}
