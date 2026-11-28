// Inline styles only: Gmail and Outlook strip <style> blocks in many cases.
const layout = (title, inner) => `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#0b1020;font-family:Inter,Segoe UI,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b1020;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#111830;border:1px solid #1f2a48;border-radius:16px;overflow:hidden;">
        <tr><td style="padding:28px 32px 8px 32px;">
          <div style="font-size:20px;font-weight:800;color:#ffffff;letter-spacing:-0.3px;">
            <span style="color:#8b7bff;">&#9670;</span> SkillBridge
          </div>
        </td></tr>
        <tr><td style="padding:8px 32px 32px 32px;color:#c7cbe0;font-size:15px;line-height:1.6;">
          ${inner}
        </td></tr>
        <tr><td style="padding:16px 32px;background:#0d1328;color:#6b7394;font-size:12px;">
          You received this email because someone used this address on SkillBridge. If this wasn't you, you can safely ignore it.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

const otpTemplate = (otp, minutes = 10) =>
  layout(
    "Verify your email",
    `<h1 style="margin:0 0 12px 0;color:#ffffff;font-size:22px;">Verify your email</h1>
     <p style="margin:0 0 20px 0;">Use this one-time code to finish creating your SkillBridge account:</p>
     <div style="margin:0 0 20px 0;padding:18px 0;text-align:center;background:#0b1020;border:1px dashed #3b4675;border-radius:12px;">
       <span style="font-size:34px;font-weight:800;letter-spacing:10px;color:#ffffff;font-family:'Courier New',monospace;">${otp}</span>
     </div>
     <p style="margin:0;">This code expires in <strong style="color:#ffffff;">${minutes} minutes</strong>. Never share it with anyone.</p>`
  )

module.exports = otpTemplate
module.exports.layout = layout
