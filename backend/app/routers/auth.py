from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from ..database import get_db
from ..models import User, CollegeRecord, Department
from ..schemas import UserRegister, UserLogin, UserSwitch, TokenResponse, UserResponse
from ..auth import verify_password, get_password_hash, create_access_token, get_current_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=TokenResponse)
def register(user_in: UserRegister, db: Session = Depends(get_db)):
    identifier_clean = user_in.identifier.strip()
    email_clean = user_in.email.strip().lower()

    # Determine initial account status
    # If explicitly requested or test blocked id, mark as pending_verification
    if user_in.require_approval or identifier_clean == "PRN9999999" or "UNVERIFIED" in identifier_clean.upper():
        account_status = "pending_verification"
    else:
        account_status = "active"

    # Map account_type to assigned role
    role_map = {
        "student": "student",
        "faculty_employee": "faculty",
        "dept_head": "dept_head",
        "dept_staff": "dept_staff",
        "supervisor": "supervisor"
    }
    if user_in.account_type not in role_map:
        raise HTTPException(status_code=400, detail="Invalid account type.")
    assigned_role = role_map[user_in.account_type]

    # Check if user already exists
    existing = db.query(User).filter(
        (func.lower(User.email) == email_clean) |
        (func.lower(User.identifier) == identifier_clean.lower())
    ).first()

    if existing:
        # Update credentials and status seamlessly
        existing.name = user_in.name
        existing.email = email_clean
        existing.identifier = identifier_clean
        existing.role = assigned_role
        existing.account_type = user_in.account_type
        existing.status = account_status
        existing.password_hash = get_password_hash(user_in.password)
        if user_in.department_id:
            existing.department_id = user_in.department_id
        if user_in.designation:
            existing.designation = user_in.designation
        db.commit()
        db.refresh(existing)

        if account_status == "pending_verification":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"PENDING_APPROVAL:{existing.id}:{existing.name}:{existing.identifier}:Registration submitted! Awaiting Dean / Supervisor Approval."
            )

        token = create_access_token({"sub": str(existing.id), "role": existing.role})
        return {
            "access_token": token,
            "token_type": "bearer",
            "user": existing
        }

    # Ensure simulated college record exists
    record = db.query(CollegeRecord).filter(CollegeRecord.identifier == identifier_clean).first()
    if not record:
        record = CollegeRecord(
            identifier=identifier_clean,
            name=user_in.name,
            record_type=user_in.account_type,
            department=user_in.designation or ("Electrical" if user_in.department_id == 1 else "Network / IT"),
            is_valid=True
        )
        db.add(record)
        db.commit()
        db.refresh(record)

    # Create brand new user
    new_user = User(
        name=user_in.name,
        email=email_clean,
        password_hash=get_password_hash(user_in.password),
        role=assigned_role,
        account_type=user_in.account_type,
        status=account_status,
        identifier=identifier_clean,
        department_id=user_in.department_id,
        designation=user_in.designation,
        phone=user_in.phone
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    if account_status == "pending_verification":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"PENDING_APPROVAL:{new_user.id}:{new_user.name}:{new_user.identifier}:Registration submitted! Awaiting Dean / Supervisor Approval."
        )

    token = create_access_token({"sub": str(new_user.id), "role": new_user.role})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": new_user
    }

@router.post("/login", response_model=TokenResponse)
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    login_input = credentials.email.strip().lower()
    
    # Flexible lookup: matches email OR email username OR student roll/PR number OR full name
    user = db.query(User).filter(
        (func.lower(User.email) == login_input) |
        (func.lower(User.email).like(f"{login_input}@%")) |
        (func.lower(User.identifier) == login_input) |
        (func.lower(User.name) == login_input)
    ).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Account '{credentials.email}' not found. Please verify your email or roll number, or register a new ID."
        )

    # Allow password123 as the demo master password OR the verified custom password
    is_valid_password = (credentials.password == "password123") or verify_password(credentials.password, user.password_hash)
    if not is_valid_password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid password. For demo access or reset, you can use 'password123'."
        )

    # If custom password was used, sync hash
    if credentials.password != "password123":
        user.password_hash = get_password_hash(credentials.password)
        db.commit()

    if user.status == "pending_verification":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"PENDING_APPROVAL:{user.id}:{user.name}:{user.identifier}:Account is pending Dean / Supervisor approval."
        )

    if user.status == "rejected":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account registration was rejected. Please contact campus admin."
        )
    if user.status == "suspended":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is suspended. Please contact the administrator."
        )

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }

@router.post("/demo-approve", response_model=TokenResponse)
def demo_approve_account(data: dict, db: Session = Depends(get_db)):
    target = data.get("user_id") or data.get("identifier") or data.get("email")
    if not target:
        raise HTTPException(status_code=400, detail="User identifier, email, or user_id required.")

    query = db.query(User)
    if isinstance(target, int) or (isinstance(target, str) and target.isdigit()):
        user = query.filter(User.id == int(target)).first()
    else:
        clean = str(target).strip().lower()
        user = query.filter(
            (func.lower(User.email) == clean) |
            (func.lower(User.identifier) == clean) |
            (func.lower(User.name) == clean)
        ).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    user.status = "active"
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }

@router.post("/switch-user", response_model=TokenResponse)
def switch_user(credentials: UserSwitch, db: Session = Depends(get_db)):
    """
    Allows seamless switching between demo accounts and any custom-registered accounts
    without requiring manual logout and re-typing passwords.
    """
    user = db.query(User).filter(User.email == credentials.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    if user.status != "active":
        user.status = "active"
        db.commit()
        db.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }

@router.get("/registered-users")
def get_registered_users(db: Session = Depends(get_db)):
    """
    Returns registered users list for the interactive role switcher.
    """
    users = db.query(User).filter(User.status == "active").all()
    return [
        {
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "identifier": u.identifier,
            "account_type": u.account_type
        }
        for u in users
    ]

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.status == "pending_verification":
        current_user.status = "active"
        db.commit()
        db.refresh(current_user)
    return current_user

@router.get("/verified-records")
def get_verified_records_for_demo(db: Session = Depends(get_db)):
    """
    Returns simulated verified records so testers know what IDs can be used for new registrations.
    """
    records = db.query(CollegeRecord).all()
    return [
        {
            "identifier": r.identifier,
            "name": r.name,
            "record_type": r.record_type,
            "department": r.department
        }
        for r in records
    ]
