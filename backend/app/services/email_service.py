"""
Email service for CreativeHut — sends branded transactional emails
using SMTP (Gmail App Password, SendGrid, etc.)
"""

import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from app.core.config import settings

logger = logging.getLogger("creative_hut")


def _base_template(content: str) -> str:
    """Wrap email body content in the branded CreativeHut template."""
    return f"""\
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 20px;">
<tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08);">

  <!-- Header -->
  <tr><td style="background:#4f46e5;padding:32px 40px;text-align:center;">
    <table cellpadding="0" cellspacing="0" style="margin:0 auto;">
    <tr>
      <td style="width:36px;height:36px;background:rgba(255,255,255,0.2);border-radius:8px;text-align:center;vertical-align:middle;font-size:18px;font-weight:900;color:#ffffff;">C</td>
      <td style="padding-left:10px;font-size:20px;font-weight:700;color:#ffffff;letter-spacing:-0.3px;">CreativeHut</td>
    </tr>
    </table>
  </td></tr>

  <!-- Body -->
  <tr><td style="padding:36px 40px 32px;">
    {content}
  </td></tr>

  <!-- Footer -->
  <tr><td style="padding:20px 40px 28px;border-top:1px solid #f1f5f9;text-align:center;">
    <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.5;">
      This email was sent by CreativeHut — Bangladesh's freelancing platform.<br>
      If you didn't request this, you can safely ignore it.
    </p>
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>"""


def _send_email(to_email: str, subject: str, html_body: str) -> None:
    """Send an HTML email via SMTP. Fails silently with a log if creds are missing."""
    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        logger.warning("SMTP not configured — email to %s not sent (subject: %s)", to_email, subject)
        return

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_USER}>"
    msg["To"] = to_email
    msg.attach(MIMEText(html_body, "html"))

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
            server.starttls()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.sendmail(settings.SMTP_USER, to_email, msg.as_string())
        logger.info("Email sent to %s: %s", to_email, subject)
    except Exception:
        logger.exception("Failed to send email to %s", to_email)


def send_verification_email(to_email: str, name: str, token: str) -> None:
    """Send the email-verification link after registration."""
    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={token}"
    content = f"""\
    <h2 style="margin:0 0 8px;font-size:22px;font-weight:700;color:#0f172a;">Verify your email</h2>
    <p style="margin:0 0 24px;font-size:14px;color:#64748b;line-height:1.6;">
      Hi {name}, thanks for signing up! Click the button below to verify your email address and activate your account.
    </p>
    <table cellpadding="0" cellspacing="0" style="margin:0 auto 24px;">
    <tr><td style="background:#4f46e5;border-radius:10px;padding:14px 36px;">
      <a href="{verify_url}" style="color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;display:inline-block;">Verify Email Address</a>
    </td></tr>
    </table>
    <p style="margin:0;font-size:13px;color:#94a3b8;line-height:1.5;">
      Or copy this link into your browser:<br>
      <a href="{verify_url}" style="color:#4f46e5;word-break:break-all;">{verify_url}</a>
    </p>"""
    _send_email(to_email, "Verify your CreativeHut account", _base_template(content))


def send_password_reset_email(to_email: str, name: str, token: str) -> None:
    """Send the password-reset link."""
    reset_url = f"{settings.FRONTEND_URL}/reset-password?token={token}"
    content = f"""\
    <h2 style="margin:0 0 8px;font-size:22px;font-weight:700;color:#0f172a;">Reset your password</h2>
    <p style="margin:0 0 24px;font-size:14px;color:#64748b;line-height:1.6;">
      Hi {name}, we received a request to reset your password. Click the button below to choose a new one. This link expires in 30 minutes.
    </p>
    <table cellpadding="0" cellspacing="0" style="margin:0 auto 24px;">
    <tr><td style="background:#4f46e5;border-radius:10px;padding:14px 36px;">
      <a href="{reset_url}" style="color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;display:inline-block;">Reset Password</a>
    </td></tr>
    </table>
    <p style="margin:0;font-size:13px;color:#94a3b8;line-height:1.5;">
      If you didn't request this, no action is needed — your password won't change.<br><br>
      Or copy this link:<br>
      <a href="{reset_url}" style="color:#4f46e5;word-break:break-all;">{reset_url}</a>
    </p>"""
    _send_email(to_email, "Reset your CreativeHut password", _base_template(content))
