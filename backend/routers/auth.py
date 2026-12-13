import os
import io
import re
import hmac
import hashlib
import secrets
from datetime import datetime, timedelta
import bcrypt
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pydantic import BaseModel, EmailStr
from pypdf import PdfReader
from database import get_db, log_activity
from auth_utils import create_access_token
from parser_utils import calculate_ats_score
from email_utils import send_otp_email, is_email_delivery_configured

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _hash_otp(email: str, purpose: str, otp: str) -> str:
    secret = (os.getenv("JWT_SECRET") or "smarthire_otp_secret").encode("utf-8")
    msg = f"{email}:{purpose}:{otp.strip()}".encode("utf-8")
    return hmac.new(secret, msg, hashlib.sha256).hexdigest()


def _issue_otp(cursor, conn, email: str, purpose: str, name: str) -> tuple[bool, str]:
    otp_code = str(secrets.randbelow(900000) + 100000)
    otp_hash = _hash_otp(email, purpose, otp_code)
    expires_at = datetime.utcnow() + timedelta(minutes=10)
    cursor.execute(
        """
        INSERT INTO email_otps (email, otp_hash, purpose, expires_at)
        VALUES (%s, %s, %s, %s)
        ON DUPLICATE KEY UPDATE otp_hash = VALUES(otp_hash), expires_at = VALUES(expires_at)
        """,
        (email, otp_hash, purpose, expires_at),
    )
    conn.commit()
    return send_otp_email(to_email=email, otp_code=otp_code, purpose=purpose, recipient_name=name)


def _verify_and_consume_otp(cursor, conn, email: str, purpose: str, otp: str) -> None:
    cursor.execute(
        "SELECT otp_hash, expires_at FROM email_otps WHERE email = %s AND purpose = %s",
        (email, purpose),
    )
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=400, detail="No active OTP found. Please request a new code.")

    if row["expires_at"] < datetime.utcnow():
        cursor.execute("DELETE FROM email_otps WHERE email = %s AND purpose = %s", (email, purpose))
        conn.commit()
        raise HTTPException(status_code=400, detail="OTP has expired. Please request a new code.")

    expected_hash = _hash_otp(email, purpose, otp)
    if not hmac.compare_digest(row["otp_hash"], expected_hash):
        raise HTTPException(status_code=400, detail="Invalid OTP code!")

    cursor.execute("DELETE FROM email_otps WHERE email = %s AND purpose = %s", (email, purpose))
    conn.commit()


class SendSignupOtpSchema(BaseModel):
    name: str
    email: EmailStr


class RegisterSchema(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str
    company: Optional[str] = None
    otp: Optional[str] = None


class LoginSchema(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordSchema(BaseModel):
    email: EmailStr


class ResetPasswordSchema(BaseModel):
    email: EmailStr
    otp: str
    new_password: str


# SEND SIGNUP OTP API
@router.post("/send-signup-otp")
def send_signup_otp(payload: SendSignupOtpSchema, db=Depends(get_db)):
    conn, cursor = db
    clean_email = payload.email.strip().lower()
    cursor.execute("SELECT id FROM users WHERE email = %s", (clean_email,))
    if cursor.fetchone():
        raise HTTPException(status_code=400, detail="Email already registered!")

    sent, err_detail = _issue_otp(cursor, conn, clean_email, "signup", payload.name.strip())
    if not sent:
        raise HTTPException(status_code=500, detail=err_detail or "Failed to send OTP email. Please try again.")

    return {
        "message": "6-digit verification OTP sent to your email.",
        "email_configured": is_email_delivery_configured(),
    }


# REGISTER API
@router.post("/register")
def register(user: RegisterSchema, db=Depends(get_db)):
    conn, cursor = db
    clean_email = user.email.strip().lower()
    cursor.execute("SELECT id FROM users WHERE email = %s", (clean_email,))
    if cursor.fetchone():
        raise HTTPException(status_code=400, detail="Email already registered!")

    if user.otp:
        _verify_and_consume_otp(cursor, conn, clean_email, "signup", user.otp)
    elif is_email_delivery_configured():
        raise HTTPException(status_code=400, detail="Email OTP verification is required.")

    hashed_password = bcrypt.hashpw(user.password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    query = "INSERT INTO users (name, email, password, role, company) VALUES (%s, %s, %s, %s, %s)"
    cursor.execute(query, (user.name, clean_email, hashed_password, user.role, user.company))
    conn.commit()
    log_activity(db, user.name, "Registered", user.name, user.role.capitalize(), f"{user.role.capitalize()} account created successfully.", "auth")
    return {"message": "Registration Successful!"}


# FORGOT PASSWORD - SEND OTP API
@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordSchema, db=Depends(get_db)):
    conn, cursor = db
    clean_email = payload.email.strip().lower()
    cursor.execute("SELECT id, name FROM users WHERE email = %s", (clean_email,))
    user = cursor.fetchone()
    if not user:
        raise HTTPException(status_code=404, detail="No account found with this email address.")

    sent, err_detail = _issue_otp(cursor, conn, clean_email, "reset", user["name"])
    if not sent:
        raise HTTPException(status_code=500, detail=err_detail or "Failed to send reset OTP. Please try again.")

    return {
        "message": "6-digit password reset OTP sent to your email.",
        "email_configured": is_email_delivery_configured(),
    }


# RESET PASSWORD WITH OTP API
@router.post("/reset-password")
def reset_password(payload: ResetPasswordSchema, db=Depends(get_db)):
    conn, cursor = db
    clean_email = payload.email.strip().lower()
    if len(payload.new_password or "") < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long.")

    cursor.execute("SELECT id, name, role FROM users WHERE email = %s", (clean_email,))
    user = cursor.fetchone()
    if not user:
        raise HTTPException(status_code=404, detail="No account found with this email address.")

    _verify_and_consume_otp(cursor, conn, clean_email, "reset", payload.otp)

    hashed_password = bcrypt.hashpw(payload.new_password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    cursor.execute("UPDATE users SET password = %s WHERE email = %s", (hashed_password, clean_email))
    conn.commit()
    log_activity(db, user["name"], "Reset Password", user["name"], user["role"].capitalize(), "Password reset via email OTP.", "auth")
    return {"message": "Password reset successful! You can now log in."}

# LOGIN API
@router.post("/login")
def login(credentials: LoginSchema, db=Depends(get_db)):
    conn, cursor = db
    clean_email = credentials.email.strip().lower()
    
    # User ko email se dhoondo
    cursor.execute("SELECT * FROM users WHERE email = %s", (clean_email,))
    user = cursor.fetchone()
    
    if not user:
        raise HTTPException(status_code=400, detail="Invalid Email or Password!")
    
    # Password check karo
    if not bcrypt.checkpw(credentials.password.encode('utf-8'), user['password'].encode('utf-8')):
        raise HTTPException(status_code=400, detail="Invalid Email or Password!")
    
    # JWT Token banao jisme user id, role, aur company name embedded hoga
    token = create_access_token({"user_id": user['id'], "role": user['role'], "company": user.get('company')})
    log_activity(db, user['name'], "Logged In", user['name'], user['role'].capitalize(), f"{user['role'].capitalize()} logged in successfully.", "auth")
    
    return {
        "message": "Login Successful!",
        "token": token,
        "user": {
            "id": user['id'],
            "name": user['name'],
            "email": user['email'],
            "role": user['role'],
            "company": user.get('company')
        }
    }

# RESUME UPLOAD + AI MATCHING + DATABASE STORAGE
@router.post("/upload-resume/{user_id}")
async def upload_resume(user_id: int, file: UploadFile = File(...), db=Depends(get_db)):
    conn, cursor = db
    
    # 1. User Validation
    cursor.execute("SELECT * FROM users WHERE id = %s", (user_id,))
    user = cursor.fetchone()
    if not user:
        raise HTTPException(status_code=404, detail="User not found!")
    
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported!")
    
    try:
        # 2. Extract Text
        contents = await file.read()
        pdf_file = io.BytesIO(contents)
        reader = PdfReader(pdf_file)
        resume_text = "".join([page.extract_text() + "\n" for page in reader.pages if page.extract_text()])
        resume_text_lower = resume_text.lower()
        
        # 3. AI Matching Logic
        cursor.execute("SELECT * FROM jobs")
        all_jobs = cursor.fetchall()
        
        matched_jobs_list = []
        total_score = 0
        
        for job in all_jobs:
            req_skills = [s.strip() for s in job['requirements'].split(',')] if job['requirements'] else []
            match_percentage = calculate_ats_score(resume_text, req_skills)
            
            total_score += match_percentage
            matched_jobs_list.append({
                "id": job["id"],
                "title": job['title'],
                "company": job['company'],
                "requirements": job["requirements"],
                "location": job["location"],
                "description": job["description"],
                "match": f"{match_percentage}%"
            })
            
        matched_jobs_list.sort(key=lambda x: int(x["match"].replace("%","")), reverse=True)
        overall_score = int(total_score / len(all_jobs)) if all_jobs else 0
        
        # 4. SAVE TO DISK AND DATABASE (resumes table)
        upload_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "uploads", "resumes")
        os.makedirs(upload_dir, exist_ok=True)
        clean_filename = file.filename.replace(" ", "_")[:200]
        safe_filename = f"{user_id}_{clean_filename}"
        saved_file_path = os.path.join(upload_dir, safe_filename)
        with open(saved_file_path, "wb") as f_out:
            f_out.write(contents)

        cursor.execute("SELECT id FROM resumes WHERE candidate_id = %s", (user_id,))
        if cursor.fetchone():
            cursor.execute("UPDATE resumes SET file_name=%s, extracted_text=%s, overall_score=%s, file_path=%s WHERE candidate_id=%s", 
                           (file.filename[:250], resume_text, overall_score, saved_file_path, user_id))
        else:
            cursor.execute("INSERT INTO resumes (candidate_id, file_name, extracted_text, overall_score, file_path) VALUES (%s, %s, %s, %s, %s)", 
                           (user_id, file.filename[:250], resume_text, overall_score, saved_file_path))
        conn.commit()
        
        # --- NEW: Auto-sync extracted skills, phone, and location to user_profiles table ---
        try:
            parsed_phone = "Not Specified"
            parsed_location = "Not Specified"
            parsed_skills = []
            
            import re
            # Parse Phone Number
            phone_match = re.search(r"(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}", resume_text)
            if phone_match:
                parsed_phone = phone_match.group(0).strip()
                
            # Parse Location
            loc_patterns = [
                r"(?:Location|Address|Residing in|Lives in)[:\s]+([^\n|]+)",
                r"\b(?:Bangalore|Bengaluru|Mumbai|Delhi|Pune|Hyderabad|Chennai|Kolkata|Maharashtra|Karnataka|Telangana|Tamil\s*Nadu|India)\b"
            ]
            for pattern in loc_patterns:
                match = re.search(pattern, resume_text, re.IGNORECASE)
                if match:
                    if len(match.groups()) > 0 and match.group(1):
                        parsed_location = match.group(1).strip()
                    else:
                        parsed_location = match.group(0).strip()
                    break
                    
            from parser_utils import extract_skills
            parsed_skills = extract_skills(resume_text, cursor)
                    
            skills_str = ", ".join(parsed_skills) if parsed_skills else ""
            clean_phone = (parsed_phone if parsed_phone != "Not Specified" else "")[:95]
            clean_location = (parsed_location if parsed_location != "Not Specified" else "")[:245]
            
            # Check if profile exists, if yes update it
            cursor.execute("SELECT user_id FROM user_profiles WHERE user_id = %s", (user_id,))
            if cursor.fetchone():
                cursor.execute("""
                    UPDATE user_profiles 
                    SET phone = %s, location = %s, skills = %s 
                    WHERE user_id = %s
                """, (clean_phone, clean_location, skills_str, user_id))
            else:
                # Insert a profile with these skills
                cursor.execute("SELECT COUNT(*) as count FROM users WHERE role = 'candidate' AND id <= %s", (user_id,))
                cand_count_res = cursor.fetchone()
                cand_count = cand_count_res['count'] if isinstance(cand_count_res, dict) else cand_count_res[0]
                student_id = f"STU-2026-{str(cand_count).zfill(4)}"

                cursor.execute("""
                    INSERT INTO user_profiles 
                    (user_id, phone, location, course_role, student_emp_id, skills, 
                     placement_ready, profile_status, profile_completed, backend_progress, 
                     frontend_progress, interview_progress, placement_insights_title, placement_insights_desc) 
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """, (
                    user_id,
                    clean_phone,
                    clean_location,
                    "SmartHire Candidate",
                    student_id,
                    skills_str,
                    None,
                    "Pending",
                    None,
                    0,
                    0,
                    0,
                    None,
                    None
                ))
            conn.commit()
        except Exception as profile_err:
            print(f"Warning: Could not auto-sync profile details: {profile_err}")

        try:
            log_activity(db, user['name'], "Uploaded Resume", file.filename[:200], "Candidate", f"Uploaded resume analyzed successfully with ATS compatibility match of {overall_score}%.", "ai")
        except Exception as log_err:
            print(f"Warning: Could not log upload activity: {log_err}")
        
        return {
            "status": "Success",
            "message": "Resume analyzed and saved successfully!",
            "overall_ai_index": overall_score,
            "recommended_jobs": matched_jobs_list
        }
        
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"Error during upload_resume: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Database saving failed: {str(e)}")
