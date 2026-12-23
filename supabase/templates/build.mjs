// Writes the emails Supabase Auth sends (sign-up, password reset…) into this folder, all in the app's look.
// Change the texts or the layout here, run `node supabase/templates/build.mjs`, then paste the HTML into Supabase
// (see README.md). Emails can't use the app's CSS: colours are the ones from `globals.css`, the layout is tables with
// inline styles, and there are no HTML comments because Supabase strips them.
import { writeFileSync } from 'node:fs'

const PAGE = '#6b5b7b'
const PAGE_MUTED = '#E8E3ED'
const CARD = '#2b2b2e'
const SUNKEN = '#1f1f22'
const BORDER = '#45454b'
const MUTED = '#B9B2C1'
const GOLD = '#F2C14E'
const ON_GOLD = '#2b2b2e'

const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
const SERIF = "Lora, Georgia, 'Times New Roman', serif"

/** A link to `src/app/auth/confirm`, which signs the user in and opens `next`. Works in any browser. */
const confirmLink = (type, next) => `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=${type}&amp;next=${next}`

const EMAILS = {
  confirm: {
    preview: 'One tap and your account is ready.',
    title: 'Confirm your email',
    text: 'Welcome to Ironza! Confirm your email address and you can start planning your week.',
    button: 'Confirm email',
    link: confirmLink('email', '/dashboard'),
    note: 'Didn’t sign up for Ironza? You can ignore this email.',
  },
  recovery: {
    preview: 'Pick a new password for your account.',
    title: 'Set a new password',
    text: 'Someone asked for a new password for your Ironza account. If that was you, tap the button to pick one.',
    button: 'Set new password',
    link: confirmLink('recovery', '/password'),
    note: 'Didn’t ask for this? You can ignore this email. Your password stays the same.',
  },
  invite: {
    preview: 'Your place in Ironza is ready.',
    title: 'You’re invited to Ironza',
    text: 'Plan your week, track every set and see how far you’ve come. Accept the invite, then pick a password.',
    button: 'Accept invite',
    link: confirmLink('invite', '/password'),
    note: 'Weren’t expecting this? You can ignore this email.',
  },
  'magic-link': {
    preview: 'Your link to sign in.',
    title: 'Sign in to Ironza',
    text: 'Tap the button to sign in. No password needed.',
    button: 'Sign in',
    link: confirmLink('email', '/dashboard'),
    note: 'Didn’t try to sign in? You can ignore this email.',
  },
  'email-change': {
    preview: 'Confirm the change of your email address.',
    title: 'Confirm your new email',
    text: `You asked to change the email of your Ironza account to <strong style="color:#ffffff;">{{ .NewEmail }}</strong>. Tap the button to confirm it.`,
    button: 'Confirm change',
    link: confirmLink('email_change', '/settings'),
    note: 'Didn’t ask for this? Don’t tap the button, and change your password in Ironza.',
  },
  reauthentication: {
    preview: 'Your code to confirm it’s you.',
    title: 'Confirm it’s you',
    text: 'Enter this code in Ironza to continue.',
    code: '{{ .Token }}',
    note: 'Didn’t ask for this code? Don’t share it with anyone, and change your password in Ironza.',
  },
}

/** The barbell from the app icon, lying down: [width, height] of each part. Built from cells, so it shows even where images are blocked. */
const PLATES = [[5, 10], [7, 30], [9, 44]]
const part = ([width, height], radius) =>
  `<td style="padding:0 1px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="${width}" height="${height}" bgcolor="${GOLD}" style="width:${width}px;height:${height}px;background-color:${GOLD};border-radius:${radius}px;font-size:0;line-height:0;">&nbsp;</td></tr></table></td>`
const barbell = `<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr>
                  ${[...PLATES.map((plate) => part(plate, 2)), part([72, 6], 0), ...PLATES.toReversed().map((plate) => part(plate, 2))].join('\n                  ')}
                </tr></table>`

const action = ({ button, link }) => `<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr>
                  <td align="center" bgcolor="${GOLD}" style="background-color:${GOLD};border-radius:999px;">
                    <a href="${link}" style="display:inline-block;padding:15px 36px;font-family:${SANS};font-size:16px;line-height:20px;font-weight:700;color:${ON_GOLD};text-decoration:none;border-radius:999px;">${button}</a>
                  </td>
                </tr></table>
                <p style="margin:28px 0 0;font-family:${SANS};font-size:13px;line-height:20px;color:${MUTED};">The link works once, and only for a short time. If the button doesn’t open, copy this into your browser:</p>
                <p style="margin:6px 0 0;font-family:${SANS};font-size:12px;line-height:18px;word-break:break-all;"><a href="${link}" style="color:${GOLD};text-decoration:underline;word-break:break-all;">${link}</a></p>`

const codeBox = ({ code }) => `<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr>
                  <td align="center" bgcolor="${SUNKEN}" style="background-color:${SUNKEN};border:1px solid ${BORDER};border-radius:16px;padding:18px 28px;font-family:Menlo, Consolas, 'Courier New', monospace;font-size:32px;line-height:40px;font-weight:700;letter-spacing:6px;color:${GOLD};">${code}</td>
                </tr></table>
                <p style="margin:28px 0 0;font-family:${SANS};font-size:13px;line-height:20px;color:${MUTED};">The code only works for a short time.</p>`

const page = (email) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <meta name="supported-color-schemes" content="dark">
  <title>${email.title}</title>
  <style>
    :root { color-scheme: dark; supported-color-schemes: dark; }
    @media (max-width: 480px) {
      .card { padding: 32px 22px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${PAGE};" bgcolor="${PAGE}">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${email.preview}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${PAGE}" style="background-color:${PAGE};">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;">
          <tr>
            <td align="center" style="padding:0 0 24px;">
              <table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr>
                <td style="padding:0 10px 0 0;"><img src="{{ .SiteURL }}/icon-192x192.png" width="40" height="40" alt="" style="display:block;width:40px;height:40px;border:0;border-radius:9px;"></td>
                <td style="font-family:${SERIF};font-size:24px;line-height:40px;font-weight:700;color:#ffffff;">Ironza</td>
              </tr></table>
            </td>
          </tr>
          <tr>
            <td class="card" align="center" bgcolor="${CARD}" style="background-color:${CARD};border-radius:24px;padding:40px 36px;text-align:center;">
                ${barbell}
                <h1 style="margin:26px 0 0;font-family:${SERIF};font-size:28px;line-height:36px;font-weight:700;color:#ffffff;">${email.title}</h1>
                <p style="margin:12px 0 28px;font-family:${SANS};font-size:16px;line-height:25px;color:${MUTED};">${email.text}</p>
                ${email.code ? codeBox(email) : action(email)}
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:24px 12px 0;font-family:${SANS};font-size:13px;line-height:20px;color:${PAGE_MUTED};text-align:center;">
              ${email.note}<br><br>
              <a href="{{ .SiteURL }}" style="color:#FADD95;text-decoration:none;font-weight:700;">Open Ironza</a> &nbsp;·&nbsp; <a href="{{ .SiteURL }}/privacy" style="color:${PAGE_MUTED};text-decoration:underline;">Privacy</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`

for (const [name, email] of Object.entries(EMAILS)) {
  writeFileSync(new URL(`${name}.html`, import.meta.url), page(email))
}
