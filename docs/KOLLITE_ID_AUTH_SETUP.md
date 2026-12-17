# KOLLITE ID — Email Verification & Google OAuth Setup

## 1. Root Cause of Previous Email Verification Failure
- `src/app/api/auth/register/route.ts` did not pass `emailRedirectTo` to `supabase.auth.signUp()`.
- There was no `/auth/callback` route to verify `token_hash` or exchange OAuth `code`, no `/verify-email` UI page, and no `/api/auth/resend` endpoint.
- Supabase's built-in default sender (`noreply@mail.app.supabase.io`) is Supabase-branded and strictly rate-limited.

## 2. Application Changes Implemented
- `src/app/auth/callback/route.ts`: Handles `token_hash` + `type` email verification and Google OAuth PKCE `code` exchange.
- `src/app/verify-email/page.tsx`: Handles `verifying`, `verified`, `expired`, `invalid`, `failed`, `already_verified`, and `pending` states with Resend Verification.
- `src/app/api/auth/resend/route.ts`: Resends verification links cleanly.
- `src/app/login/page.tsx`: Added official **"Continue with Google"** button + KOLLITE ID flow.
- `src/lib/email/kollite-id-template.ts`: Branded HTML email template (`Verify your KOLLITE ID`).

## 3. Provider Configuration Required (External Credentials Needed from User)
1. **Supabase Auth -> URL Configuration**:
   - **Site URL**: `https://kollite.thekolli-tech.workers.dev`
   - **Redirect URLs**:
     - `https://kollite.thekolli-tech.workers.dev/auth/callback`
     - `http://localhost:3000/auth/callback`
2. **Supabase Auth -> Email Templates (`Confirm signup`)**:
   - Paste the HTML from `src/lib/email/kollite-id-template.ts` (uses `{{ .ConfirmationURL }}`).
3. **Custom SMTP (for `KOLLITE ID <no-reply@your-verified-domain>`):**
   - Configure Resend / Postmark / SES SMTP credentials in Supabase **Authentication -> SMTP Settings** after verifying your sending domain's SPF/DKIM DNS records.
4. **Google OAuth (`Authentication -> Providers -> Google`)**:
   - Create OAuth 2.0 Web Client credentials in Google Cloud Console with Authorized Redirect URI:
     `https://dgjphnbeqwjjbuefqimt.supabase.co/auth/v1/callback`
   - Paste **Client ID** and **Client Secret** into Supabase Google Provider.
