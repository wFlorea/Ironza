# Emails from Supabase Auth

`build.mjs` holds the texts and the layout and writes the six `.html` files; don't edit those by hand. After a change
run `node supabase/templates/build.mjs`, then paste the HTML and the subject into Supabase → Authentication → Emails.
Nothing here is sent until it's pasted there.

| File | Template in Supabase | Subject | Sent by the app today |
| --- | --- | --- | --- |
| `confirm.html` | Confirm sign up | Confirm your email for Ironza | yes |
| `recovery.html` | Reset password | Set a new Ironza password | yes (forgot password, Settings → Change password) |
| `invite.html` | Invite user | You’re invited to Ironza | no |
| `magic-link.html` | Magic link or OTP | Your Ironza sign-in link | no |
| `email-change.html` | Change email address | Confirm your new email for Ironza | no |
| `reauthentication.html` | Reauthentication | {{ .Token }} is your Ironza code | no |

The links go to `/auth/confirm` on the Site URL set in Supabase, and the logo is loaded from there too
(`public/icon-192x192.png`), so both follow along when the domain changes.
