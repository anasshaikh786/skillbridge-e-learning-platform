const dns = require("dns")
const mongoose = require("mongoose")
const { ensureDefaultCategories } = require("../utils/seedCategories")

const usePublicDns = () => dns.setServers(["8.8.8.8", "1.1.1.1", "8.8.4.4"])

// Force public DNS up front with USE_PUBLIC_DNS=true
if (process.env.USE_PUBLIC_DNS === "true") usePublicDns()

const isSrvLookupFailure = (err) =>
  /querySrv|ENOTFOUND|ECONNREFUSED|ETIMEOUT/.test(err?.message || "") &&
  String(process.env.MONGODB_URL).startsWith("mongodb+srv://")

exports.connect = async () => {
  if (!process.env.MONGODB_URL) {
    console.error("❌ MONGODB_URL is not set")
    return
  }
  try {
    await mongoose.connect(process.env.MONGODB_URL)
  } catch (err) {
    // Some ISP / campus DNS resolvers refuse SRV lookups used by mongodb+srv://.
    // Retry once through public resolvers before giving up.
    if (!isSrvLookupFailure(err)) {
      // Never log the connection string - it contains the DB password
      console.error("❌ DB Connection Failed:", err.message)
      return
    }
    console.warn("⚠️  SRV lookup failed with system DNS, retrying with public DNS…")
    usePublicDns()
    try {
      await mongoose.connect(process.env.MONGODB_URL)
    } catch (retryErr) {
      console.error("❌ DB Connection Failed:", retryErr.message)
      return
    }
  }
  console.log("✅ DB Connection Success")
  await ensureDefaultCategories()
}
