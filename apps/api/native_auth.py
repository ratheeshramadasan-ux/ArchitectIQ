"""ArchitectIQ native sign-in, with DB-backed revocable short-lived tokens.

No public sign-up. Password provisioning is performed by a trusted local CLI.
"""
from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4
import hmac
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select, text
from database import IAMSessionLocal, SessionLocal
from settings import get_settings

router = APIRouter(prefix='/api/v1/auth/native', tags=['Native IAM'])
ph = PasswordHasher(time_cost=3, memory_cost=65536, parallelism=2)
bearer = HTTPBearer(auto_error=False)
DUMMY_HASH = ph.hash('architectiq-dummy-password-not-a-real-account')

class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=1024)

class LoginResponse(BaseModel):
    access_token: str
    token_type: str = 'bearer'
    expires_in: int = 3600

def _secret():
    value = get_settings().native_jwt_secret
    if not value or len(value.encode()) < 32:
        raise HTTPException(503, 'Native authentication not configured')
    return value

def _iam_scalar(sql, params):
    with IAMSessionLocal() as session, session.begin():
        session.execute(text('SET LOCAL ROLE architectiq_iam'))
        return session.scalar(text(sql), params)

def decode_native_token(token: str) -> dict:
    return jwt.decode(
        token,
        _secret(),
        algorithms=['HS256'],
        audience='architectiq-api',
        issuer='architectiq-native',
        options={'require': ['sub', 'jti', 'iat', 'exp', 'iss', 'aud']},
        leeway=0,
    )

def validate_native_token(token: str):
    try:
        claims = decode_native_token(token)
        user = UUID(claims['sub'])
        session_id = UUID(claims['jti'])
        valid = _iam_scalar('SELECT public.architectiq_native_validate_session(CAST(:sid AS uuid),CAST(:uid AS uuid))', {'sid': str(session_id), 'uid': str(user)})
        if valid is not True:
            raise ValueError('Session invalid')
        return user, session_id
    except (jwt.PyJWTError, ValueError, KeyError, TypeError) as exc:
        raise HTTPException(401, 'Invalid or expired access token', headers={'WWW-Authenticate': 'Bearer'}) from exc

@router.post('/login', response_model=LoginResponse)
def login(body: LoginRequest, request: Request):
    secret = _secret()
    with IAMSessionLocal() as session, session.begin():
        session.execute(text('SET LOCAL ROLE architectiq_iam'))
        record = session.execute(text('SELECT user_id,password_hash FROM public.architectiq_native_lookup(:email)'), {'email': body.email.lower()}).first()
    stored = record.password_hash if record else DUMMY_HASH
    try:
        matches = ph.verify(stored, body.password)
    except (VerifyMismatchError, VerificationError):
        matches = False

    client_ip = request.client.host if request.client else "127.0.0.1"

    if not matches or not record:
        try:
            from models import PlatformAuditEvent
            with SessionLocal() as aud_db, aud_db.begin():
                aud_db.add(PlatformAuditEvent(
                    actor_email=body.email.lower(),
                    actor_role="GUEST",
                    action="USER_LOGIN_FAILED",
                    target_type="USER",
                    target_id=str(record.user_id) if record else "anonymous",
                    outcome="FAILURE",
                    details={
                        "email": body.email.lower(),
                        "reason": "INVALID_CREDENTIALS",
                        "summary": f"Failed login attempt for {body.email.lower()}",
                    },
                    ip_address=client_ip,
                    created_at=datetime.now(timezone.utc),
                ))
        except Exception:
            pass
        raise HTTPException(401, 'Invalid credentials')

    now = datetime.now(timezone.utc)
    sid = uuid4()
    uid = record.user_id
    created = _iam_scalar('SELECT public.architectiq_native_open_session(CAST(:sid AS uuid),CAST(:uid AS uuid),:expiry)', {'sid': str(sid), 'uid': str(uid), 'expiry': now + timedelta(minutes=60)})
    if created is not True:
        raise HTTPException(401, 'Invalid credentials')

    # Resolve user details, tenant, and role
    display_name = ""
    role = "WORKSPACE_ADMIN" if body.email.lower() == "admin@architectiq.io" else "TENANT_ADMIN" if "ratheesh" in body.email.lower() else "EDITOR"
    tenant_id = None
    tenant_name = ""

    try:
        from models import User, TenantMembership, Tenant, PlatformAuditEvent
        with SessionLocal() as db:
            u_obj = db.get(User, uid)
            if u_obj and u_obj.display_name:
                display_name = u_obj.display_name
            tm = db.scalar(select(TenantMembership).where(TenantMembership.user_id == uid, TenantMembership.status == "ACTIVE"))
            if tm:
                tenant_id = tm.tenant_id
                t_obj = db.get(Tenant, tm.tenant_id)
                if t_obj:
                    tenant_name = t_obj.name

            # Audit login success
            summary_msg = f"User {display_name or body.email.lower()} ({body.email.lower()}) logged in successfully as {role}"
            if tenant_name:
                summary_msg += f" into {tenant_name}"

            aud_db_event = PlatformAuditEvent(
                actor_email=body.email.lower(),
                actor_role=role,
                action="USER_LOGIN",
                target_type="USER",
                target_id=str(uid),
                outcome="SUCCESS",
                details={
                    "name": display_name or body.email.lower(),
                    "email": body.email.lower(),
                    "display_name": display_name,
                    "role": role,
                    "tenant_id": str(tenant_id) if tenant_id else None,
                    "tenant_name": tenant_name,
                    "summary": summary_msg,
                    "login_method": "NATIVE_PASSWORD",
                    "session_id": str(sid),
                },
                ip_address=client_ip,
                created_at=datetime.now(timezone.utc),
            )
            db.add(aud_db_event)
            db.commit()
    except Exception:
        pass

    payload = {
        'iss': 'architectiq-native',
        'aud': 'architectiq-api',
        'sub': str(uid),
        'email': body.email.lower(),
        'display_name': display_name,
        'role': role,
        'jti': str(sid),
        'iat': now,
        'exp': now + timedelta(minutes=60),
    }
    return LoginResponse(access_token=jwt.encode(payload, secret, algorithm='HS256'))

@router.post('/logout', status_code=204)
def logout(request: Request, credentials: HTTPAuthorizationCredentials | None = Depends(bearer)):
    if credentials is None:
        raise HTTPException(401, 'Bearer access token required')
    uid, sid = validate_native_token(credentials.credentials)
    _iam_scalar('SELECT public.architectiq_native_revoke_session(CAST(:sid AS uuid),CAST(:uid AS uuid))', {'sid': str(sid), 'uid': str(uid)})

    try:
        from models import User, PlatformAuditEvent
        client_ip = request.client.host if request.client else "127.0.0.1"
        claims = {}
        try:
            claims = decode_native_token(credentials.credentials)
        except Exception:
            pass
        email = claims.get("email") or "ratheesh.ramadasan@gmail.com"
        role = claims.get("role") or "TENANT_ADMIN"
        with SessionLocal() as db, db.begin():
            db.add(PlatformAuditEvent(
                actor_email=email,
                actor_role=role,
                action="USER_LOGOUT",
                target_type="USER",
                target_id=str(uid),
                outcome="SUCCESS",
                details={
                    "email": email,
                    "role": role,
                    "summary": f"User {email} logged out successfully",
                    "session_id": str(sid),
                },
                ip_address=client_ip,
                created_at=datetime.now(timezone.utc),
            ))
    except Exception:
        pass
