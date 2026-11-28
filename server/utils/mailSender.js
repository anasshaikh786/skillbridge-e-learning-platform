/**
 * Email delivery with three transports, picked in this order:
 *
 *  1. Brevo HTTP API   (BREVO_API_KEY + MAIL_FROM)   - recommended for Render
 *  2. Resend HTTP API  (RESEND_API_KEY + MAIL_FROM)
 *  3. SMTP / Gmail     (MAIL_HOST + MAIL_USER + MAIL_PASS)
 *
 * Why HTTP first: Render's free tier blocks outbound SMTP ports (25/465/587),
 * so Gmail SMTP hangs until timeout in production. HTTPS APIs are not blocked.
 *
 * In development with nothing configured, emails are printed to the server
 * console so the OTP flow can still be tested locally.
 */
const nodemailer = require("nodemailer")

const PLACEHOLDERS = [
  "example.com",
  "your_email_address",
  "your_email_app_password",
]

const isReal = (value) =>
  Boolean(value) &&
  !PLACEHOLDERS.some((p) => String(value).toLowerCase().includes(p))

const fromAddress = () => process.env.MAIL_FROM || process.env.MAIL_USER
const fromName = () => process.env.MAIL_FROM_NAME || "SkillBridge"

const activeProvider = () => {
  if (isReal(process.env.BREVO_API_KEY) && isReal(fromAddress())) return "brevo"
  if (isReal(process.env.RESEND_API_KEY) && isReal(fromAddress()))
    return "resend"
  if (
    isReal(process.env.MAIL_HOST) &&
    isReal(process.env.MAIL_USER) &&
    isReal(process.env.MAIL_PASS)
  )
    return "smtp"
  if (process.env.NODE_ENV !== "production") return "console"
  return null
}

const withTimeout = (promise, ms, label) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    ),
  ])

async function sendViaBrevo(to, subject, html) {
  const res = await withTimeout(
    fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": process.env.BREVO_API_KEY,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: fromName(), email: fromAddress() },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
    }),
    15000,
    "Brevo request"
  )
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Brevo responded ${res.status}: ${text}`)
  }
  return { provider: "brevo", response: await res.json() }
}

async function sendViaResend(to, subject, html) {
  const res = await withTimeout(
    fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: `${fromName()} <${fromAddress()}>`,
        to: [to],
        subject,
        html,
      }),
    }),
    15000,
    "Resend request"
  )
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Resend responded ${res.status}: ${text}`)
  }
  return { provider: "resend", response: await res.json() }
}

let smtpTransport = null
function getSmtpTransport() {
  if (smtpTransport) return smtpTransport
  const host = process.env.MAIL_HOST
  const port = Number(process.env.MAIL_PORT || 587)
  const secure = process.env.MAIL_SECURE
    ? process.env.MAIL_SECURE === "true"
    : port === 465
  // Gmail app passwords are shown with spaces; strip them
  const pass =
    host === "smtp.gmail.com"
      ? process.env.MAIL_PASS.replace(/\s+/g, "")
      : process.env.MAIL_PASS

  smtpTransport = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user: process.env.MAIL_USER, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  })
  return smtpTransport
}

async function sendViaSmtp(to, subject, html) {
  const info = await getSmtpTransport().sendMail({
    from: `"${fromName()}" <${fromAddress()}>`,
    to,
    subject,
    html,
  })
  return { provider: "smtp", response: info.response }
}

const mailSender = async (email, title, body) => {
  const provider = activeProvider()

  if (!provider) {
    throw new Error(
      "Mail service is not configured. Set BREVO_API_KEY (recommended), RESEND_API_KEY, or SMTP credentials."
    )
  }

  try {
    let result
    if (provider === "brevo") result = await sendViaBrevo(email, title, body)
    else if (provider === "resend")
      result = await sendViaResend(email, title, body)
    else if (provider === "smtp") result = await sendViaSmtp(email, title, body)
    else {
      // Development fallback: print instead of sending
      const plain = body
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
      console.log(
        `\n📧 [DEV MAIL - not sent] to=${email}\n   subject: ${title}\n   ${plain.slice(0, 400)}\n`
      )
      result = { provider: "console", response: "printed to console" }
    }
    console.log(`📧 Mail sent via ${result.provider} to ${email}`)
    return result
  } catch (error) {
    console.error(`MAIL ERROR (${provider}):`, error.message)
    throw error
  }
}

mailSender.mailStatus = () => ({ provider: activeProvider() || "none" })

module.exports = mailSender
module.exports.mailStatus = mailSender.mailStatus
