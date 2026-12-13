import html
import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import requests
from dotenv import load_dotenv

env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
load_dotenv(dotenv_path=env_path)

BREVO_API_URL = "https://api.brevo.com/v3/smtp/email"


def is_email_delivery_configured() -> bool:
    """Returns True if Brevo HTTPS API or SMTP credentials are configured."""
    if os.getenv("BREVO_API_KEY") and os.getenv("BREVO_SENDER_EMAIL"):
        return True
    if os.getenv("SMTP_HOST") and os.getenv("SMTP_PORT") and os.getenv("SMTP_USER") and os.getenv("SMTP_PASSWORD"):
        return True
    return False


def _dispatch_email_detailed(
    to_email: str, to_name: str, subject: str, html_content: str, fallback_filename: str
) -> tuple[bool, str]:
    """
    Dispatches an HTML email using Brevo HTTPS API first (ideal for Render/cloud platforms),
    with SMTP fallback and local-only HTML file simulation when running offline.
    Returns (success, error_detail).
    """
    brevo_key = (os.getenv("BREVO_API_KEY") or "").strip()
    sender_email = (os.getenv("BREVO_SENDER_EMAIL") or os.getenv("SMTP_USER") or "").strip()
    sender_name = (os.getenv("BREVO_SENDER_NAME") or "SmartHire").strip()
    is_cloud = os.getenv("RENDER", "").lower() == "true"

    # 1. Brevo HTTPS Transactional API
    if brevo_key:
        if brevo_key.startswith("xsmtpsib-"):
            err_msg = "Invalid BREVO_API_KEY: you entered an SMTP key (xsmtpsib-). Use an API v3 key (xkeysib-) from Brevo -> SMTP & API -> API Keys."
            print(f"[BREVO ERROR] {err_msg}")
            return False, err_msg

        if not sender_email:
            err_msg = "Missing BREVO_SENDER_EMAIL environment variable on server."
            print(f"[BREVO ERROR] {err_msg}")
            return False, err_msg

        try:
            payload = {
                "sender": {"name": sender_name, "email": sender_email},
                "to": [{"email": to_email, "name": to_name or to_email}],
                "subject": subject,
                "htmlContent": html_content,
            }
            resp = requests.post(
                BREVO_API_URL,
                headers={
                    "accept": "application/json",
                    "api-key": brevo_key,
                    "content-type": "application/json",
                },
                json=payload,
                timeout=12,
            )
            if 200 <= resp.status_code < 300:
                print(f"[BREVO] Email sent to {to_email} | Subject: {subject}")
                return True, ""
            err_msg = f"Brevo API error ({resp.status_code}): {resp.text}"
            print(f"[BREVO ERROR] {err_msg}")
            return False, err_msg
        except Exception as e:
            err_msg = f"Brevo connection error: {e}"
            print(f"[BREVO ERROR] {err_msg}")
            return False, err_msg

    # 2. SMTP Fallback
    smtp_host = os.getenv("SMTP_HOST")
    smtp_port = os.getenv("SMTP_PORT")
    smtp_user = os.getenv("SMTP_USER")
    smtp_password = os.getenv("SMTP_PASSWORD")

    if smtp_host and smtp_port and smtp_user and smtp_password:
        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = smtp_user
            msg["To"] = to_email
            msg.attach(MIMEText(html_content, "html"))

            server = smtplib.SMTP(smtp_host, int(smtp_port), timeout=12)
            server.starttls()
            server.login(smtp_user, smtp_password)
            server.sendmail(smtp_user, to_email, msg.as_string())
            server.quit()
            print(f"[SMTP] Email sent to {to_email} | Subject: {subject}")
            return True, ""
        except Exception as e:
            err_msg = f"SMTP error: {e}"
            print(f"[SMTP ERROR] {err_msg}")
            return False, err_msg

    # Do not silently pretend emails were sent in cloud production
    if is_cloud:
        err_msg = "Email service not configured on Render: set BREVO_API_KEY and BREVO_SENDER_EMAIL."
        print(f"[EMAIL CONFIG ERROR] {err_msg}")
        return False, err_msg

    # 3. Local Development Simulation Fallback
    try:
        sent_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sent_emails")
        os.makedirs(sent_dir, exist_ok=True)
        safe_name = "".join(c if c.isalnum() or c in ("_", "-", ".") else "_" for c in fallback_filename)
        file_path = os.path.join(sent_dir, safe_name)
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(html_content)
        print(f"[SIMULATED EMAIL] Saved to {file_path} | To: {to_email} | Subject: {subject}")
        return True, ""
    except Exception as e:
        err_msg = f"Local email simulation failed: {e}"
        print(f"[SIMULATION ERROR] {err_msg}")
        return False, err_msg


def _dispatch_email(to_email: str, to_name: str, subject: str, html_content: str, fallback_filename: str) -> bool:
    ok, _ = _dispatch_email_detailed(to_email, to_name, subject, html_content, fallback_filename)
    return ok


def send_otp_email(to_email: str, otp_code: str, purpose: str = "reset", recipient_name: str = "there") -> tuple[bool, str]:
    """Sends a 6-digit verification OTP email for signup or password reset."""
    safe_name = html.escape(recipient_name or "there")
    safe_otp = html.escape(otp_code)

    if purpose == "signup":
        subject = "Verify your SmartHire account - OTP Code"
        heading = "Verify your email"
        intro = "Use the 6-digit verification code below to complete your SmartHire account registration."
    else:
        subject = "Reset your SmartHire password - OTP Code"
        heading = "Password reset code"
        intro = "We received a request to reset your SmartHire password. Enter the 6-digit OTP below to continue."

    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <title>{subject}</title>
    </head>
    <body style="margin:0;padding:0;background-color:#f8fafc;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;color:#1e293b;">
        <div style="max-width:520px;margin:36px auto;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
            <div style="background:#17123B;padding:28px 32px;color:#ffffff;">
                <div style="font-size:20px;font-weight:800;letter-spacing:-0.02em;">SmartHire</div>
                <div style="font-size:13px;color:#cbd5e1;margin-top:4px;">{heading}</div>
            </div>
            <div style="padding:32px;">
                <p style="margin:0 0 14px;font-size:16px;font-weight:700;color:#0f172a;">Hi {safe_name},</p>
                <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#475569;">{intro}</p>
                <div style="background:#EEF2FF;border:1px solid #C7D2FE;border-radius:12px;padding:18px;text-align:center;margin-bottom:24px;">
                    <div style="font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#4F46E5;margin-bottom:6px;">
                        Your 6-Digit OTP
                    </div>
                    <div style="font-family:monospace;font-size:32px;font-weight:800;letter-spacing:0.25em;color:#17123B;">
                        {safe_otp}
                    </div>
                </div>
                <p style="margin:0;font-size:12px;color:#64748b;line-height:1.5;">
                    This code expires in <strong>10 minutes</strong>. If you did not request this, you can safely ignore this email.
                </p>
            </div>
            <div style="background:#f8fafc;padding:18px 32px;border-top:1px solid #f1f5f9;font-size:11px;color:#94a3b8;text-align:center;">
                SmartHire &bull; AI-powered hiring platform
            </div>
        </div>
    </body>
    </html>
    """
    return _dispatch_email_detailed(
        to_email=to_email,
        to_name=recipient_name,
        subject=subject,
        html_content=html_content,
        fallback_filename=f"otp_{purpose}_{to_email}.html",
    )


def send_interview_email(
    app_id: int,
    candidate_name: str,
    candidate_email: str,
    job_title: str,
    interview_date: str,
    interview_time: str,
    meet_link: str,
    interview_code: str = "N/A",
):
    safe_name = html.escape(candidate_name or "Candidate")
    safe_title = html.escape(job_title or "Role")
    safe_date = html.escape(interview_date or "TBD")
    safe_time = html.escape(interview_time or "TBD")
    safe_code = html.escape(interview_code or "N/A")
    safe_link = html.escape(meet_link or "#")

    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <title>Interview Invitation - SmartHire</title>
        <style>
            body {{
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                background-color: #f8fafc;
                margin: 0;
                padding: 0;
                color: #334155;
            }}
            .container {{
                max-width: 600px;
                margin: 40px auto;
                background: #ffffff;
                border-radius: 24px;
                border: 1px solid #e2e8f0;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);
                overflow: hidden;
            }}
            .header {{
                background: linear-gradient(135deg, #4F46E5, #17123B);
                color: #ffffff;
                padding: 40px 30px;
                text-align: center;
            }}
            .header h1 {{
                margin: 0;
                font-size: 24px;
                font-weight: 800;
                letter-spacing: -0.025em;
            }}
            .header p {{
                margin: 8px 0 0;
                font-size: 14px;
                opacity: 0.9;
                font-weight: 500;
            }}
            .body {{
                padding: 40px 30px;
            }}
            .greeting {{
                font-size: 18px;
                font-weight: 700;
                color: #0f172a;
                margin-bottom: 16px;
            }}
            .intro {{
                font-size: 14px;
                line-height: 1.6;
                color: #475569;
                margin-bottom: 30px;
            }}
            .details-card {{
                background-color: #f8fafc;
                border: 1px solid #f1f5f9;
                border-radius: 16px;
                padding: 24px;
                margin-bottom: 30px;
            }}
            .details-row {{
                display: flex;
                margin-bottom: 12px;
                font-size: 14px;
            }}
            .details-row:last-child {{
                margin-bottom: 0;
            }}
            .details-label {{
                font-weight: 700;
                color: #64748b;
                width: 120px;
                text-transform: uppercase;
                font-size: 11px;
                letter-spacing: 0.05em;
            }}
            .details-value {{
                color: #0f172a;
                font-weight: 600;
            }}
            .code-value {{
                font-family: monospace;
                background-color: #e2e8f0;
                padding: 2px 6px;
                border-radius: 6px;
                font-size: 13px;
                color: #0f172a;
                font-weight: bold;
            }}
            .btn-container {{
                text-align: center;
                margin-bottom: 30px;
            }}
            .btn {{
                display: inline-block;
                background-color: #4F46E5;
                color: #ffffff !important;
                text-decoration: none;
                padding: 14px 32px;
                border-radius: 12px;
                font-weight: 700;
                font-size: 14px;
                letter-spacing: 0.02em;
            }}
            .footer {{
                background-color: #f8fafc;
                padding: 24px 30px;
                text-align: center;
                border-top: 1px solid #f1f5f9;
                font-size: 11px;
                color: #94a3b8;
            }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>Interview Invitation</h1>
                <p>SmartHire Recruitment Platform</p>
            </div>
            <div class="body">
                <div class="greeting">Hi {safe_name},</div>
                <div class="intro">
                    Congratulations! You have been shortlisted for the <strong>{safe_title}</strong> position.
                    We are excited to discuss this opportunity with you. Your interview has been scheduled with our hiring team.
                </div>
                <div class="details-card">
                    <div class="details-row">
                        <div class="details-label">Position:</div>
                        <div class="details-value">{safe_title}</div>
                    </div>
                    <div class="details-row">
                        <div class="details-label">Date:</div>
                        <div class="details-value">{safe_date}</div>
                    </div>
                    <div class="details-row">
                        <div class="details-label">Time:</div>
                        <div class="details-value">{safe_time}</div>
                    </div>
                    <div class="details-row">
                        <div class="details-label">Access Passcode:</div>
                        <div class="details-value"><span class="code-value">{safe_code}</span></div>
                    </div>
                </div>
                <div class="btn-container">
                    <a href="{safe_link}" class="btn" target="_blank">Join Interview Call</a>
                </div>
                <div class="intro" style="font-size: 12px; margin-top: 20px; color: #64748b;">
                    <strong>Instructions:</strong> Please ensure your camera and microphone are working properly before the call. Click the button above at the scheduled time to enter the virtual meeting room.
                </div>
            </div>
            <div class="footer">
                <p>Sent automatically by SmartHire Recruitment Platform.</p>
                <p>&copy; 2026 SmartHire. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    """

    return _dispatch_email(
        to_email=candidate_email,
        to_name=candidate_name,
        subject=f"Interview Invitation: {job_title} - SmartHire",
        html_content=html_content,
        fallback_filename=f"interview_{app_id}.html",
    )
