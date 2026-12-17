/**
 * KOLLITE ID branded HTML email template (for Supabase Auth "Confirm signup" template
 * or custom transactional SMTP delivery). Uses Supabase's {{ .ConfirmationURL }} variable
 * so verification tokens remain generated and validated by Supabase Auth.
 */
export function buildKolliteIdVerificationEmailHtml(confirmationUrlVar = "{{ .ConfirmationURL }}"): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your KOLLITE ID</title>
</head>
<body style="margin:0;padding:0;background-color:#F8FAFC;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1E293B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:520px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;padding:32px;">
          <tr>
            <td>
              <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#0D9488;">KOLLITE ID · THEKOLLI TECH</p>
              <h1 style="margin:0 0 12px;font-size:22px;font-weight:700;color:#0F294A;">Verify your KOLLITE ID</h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
                Welcome to KOLLITE — Your intelligence. Your way. Confirm your email address to activate your KOLLITE ID and access your workspace.
              </p>
              <p style="margin:0 0 24px;">
                <a href="${confirmationUrlVar}" style="display:inline-block;background-color:#0D9488;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:10px;">
                  Verify Email
                </a>
              </p>
              <p style="margin:0 0 12px;font-size:12px;line-height:1.5;color:#475569;">
                This link expires automatically according to your Supabase Auth token expiry window. If your link has expired, request a new verification email on the KOLLITE ID verification screen.
              </p>
              <p style="margin:0;font-size:12px;line-height:1.5;color:#64748B;border-top:1px solid #E2E8F0;padding-top:16px;">
                Security note: If you did not create a KOLLITE ID, you can safely ignore this email.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
