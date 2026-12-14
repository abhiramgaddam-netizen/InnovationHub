# Switching on community features

These are sign-in, profiles, personal feeds, shared tools, likes, comments, views and the leaderboard. You can do the setup yourself in about 20 minutes. It needs no Microsoft or IT admin, and everything runs on free tiers, which is plenty for about 200 people.

**How sign-in works:** a person clicks **Create account** and enters their name, their `@tecnics.com` email and a password. On the same form they pick their role (Developers, Management, Marketing, Sales or Everyone), their interests, and which sections they want (News, Tools, Open source, Courses, Prompts, Benchmarks, Digest, Leaderboard). The hub server creates the account straight away, with no confirmation email, and signs them in. After that they sign in with email and password. Only `@tecnics.com` addresses are accepted, and you can change that with `ALLOWED_EMAIL_DOMAINS`. The only email the hub ever sends is the "Forgot password?" link.

**Trade-off:** because nothing is emailed at sign-up, the hub can't prove that the person owns the address they typed. Someone could make an account with a colleague's email if they knew it was still unused. For an internal hub this is usually fine. If someone does this, delete the account in Supabase (**Authentication → Users**) and the real owner can sign up.

Until this is done, the hub works as before, and the Share and Leaderboard pages say "not switched on yet".

## 1. Create the database (Supabase, free)
1. Go to https://supabase.com, sign up, and click **New project**. Pick the region closest to the office and save the database password somewhere.
2. Open **SQL Editor → New query**, paste all of `db/schema.sql`, and click **Run**. It should say "Success".
   Later database changes come as numbered files in `db/migrations/`. Run each new one the same way (see `db/migrations/README.md`).
3. Open **Project Settings → API keys** (and **Data API** for the URL). Add these lines to `.env` in this folder:
   ```
   SUPABASE_URL=https://xxxx.supabase.co
   SUPABASE_ANON_KEY=eyJ...            (the "anon" / "publishable" key)
   SUPABASE_SERVICE_ROLE_KEY=eyJ...    (the "service_role" / "secret" key: never share it)
   ALLOWED_EMAIL_DOMAINS=tecnics.com
   ```

## 2. Set up password sign-in
1. In Supabase, open **Authentication → Sign In / Providers → Email**. Make sure **Enable Email provider** is on and set the minimum password length to 8. Turn **off** "Allow new users to sign up" if you like: the hub creates accounts through its own server, so this only blocks people who try to sign up by calling Supabase directly. Click **Save**.
2. Open **Authentication → URL Configuration**. Set **Site URL** to the address people open the hub at (e.g. `http://localhost:3000` or your Render URL), and add the same address under **Redirect URLs**. Password-reset links bring people back here.
3. Open **Authentication → Emails → Templates → Reset Password**. Set the **Subject** to `Reset your AI Innovation Hub password` and the **Body** to:
   ```html
   <h2>Reset your password</h2>
   <p><a href="{{ .ConfirmationURL }}">Choose a new password</a></p>
   <p>If you didn't ask for this, ignore this email.</p>
   ```
4. Click **Save**. Open the link in the same browser you used on the hub.

People who signed in with emailed codes before this change have no password yet. They click **Sign in → Forgot password?** once to set one.

## 3. Let Supabase send email to everyone (free SMTP)
Supabase's built-in sender is only for testing. It sends just a few emails an hour, and only to your own Supabase team's addresses. For 200 colleagues, connect a free email service:
1. Sign up at https://www.brevo.com (free: 300 emails a day). Verify a sender address, e.g. your own `@tecnics.com` email.
2. In Brevo, open **SMTP & API → SMTP** and copy the login and the SMTP key.
3. In Supabase, open **Authentication → Emails → SMTP Settings**, turn on **Enable custom SMTP**, and fill in:
   - **Host:** `smtp-relay.brevo.com`
   - **Port:** `587`
   - **Username:** your Brevo SMTP login
   - **Password:** the Brevo SMTP key
   - **Sender email:** the address you verified in step 1
   - **Sender name:** `AI Innovation Hub`
4. In **Authentication → Rate Limits**, raise "emails per hour" to about 100.

Notes:
- **Quick test first:** you can skip this step if you only want to try it yourself. The built-in sender works for your own address if you're on the Supabase team.
- **Spam folder:** if confirmation emails land in spam, ask IT to allow-list the sender address. That's the only thing IT might need to do.
- **Email volume:** people stay signed in on their browser, and emails are only sent to confirm a new account or reset a password.

## 4. Start it and make yourself an admin
1. Restart the hub with `start.bat` or `npm run dev`. A **👤 Sign in** button appears at the top right.
2. Click **Create account**, set a password and pick your role, interests and sections. Confirm the email, then sign in.
3. In Supabase's **SQL Editor**, run:
   ```sql
   update public.profiles set is_admin = true where email = 'you@tecnics.com';
   ```
4. Wait 5 minutes or restart the hub. You'll then see the admin buttons (hide or delete any tool or comment).

## 5. Host it for everyone
See **Put it on Vercel** in the main `README.md`.

## How scores work
- **Like:** one per person per tool.
- **View:** one per person per tool per day. It counts signed-in people who open the tool from the hub.
- **Tool score:** `3 × likes + 2 × comments + 1 × views`. It is shown for the last 30 days or all time.
- **Builder score:** the sum of the scores of the tools that person shared.
