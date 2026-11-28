const { layout } = require("./emailVerificationTemplate")

exports.resetPasswordTemplate = (name, url) =>
  layout(
    "Reset your password",
    `<h1 style="margin:0 0 12px 0;color:#ffffff;font-size:22px;">Reset your password</h1>
     <p style="margin:0 0 20px 0;">Hi ${name || "there"}, we received a request to reset your SkillBridge password. The link below is valid for 1 hour.</p>
     <p style="margin:0 0 24px 0;text-align:center;">
       <a href="${url}" style="display:inline-block;padding:12px 24px;background:#8b7bff;color:#ffffff;text-decoration:none;font-weight:700;border-radius:10px;">Choose a new password</a>
     </p>
     <p style="margin:0;font-size:13px;color:#8a90ad;">Or paste this link into your browser:<br><span style="word-break:break-all;color:#a9b0d6;">${url}</span></p>`
  )
