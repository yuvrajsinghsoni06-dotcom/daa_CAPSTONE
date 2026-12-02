"""
Parcels CRUD API routes.
"""
import csv
import io
import json
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import Response, StreamingResponse
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import Parcel
from app.db.schemas import ParcelCreate, ParcelResponse, ParcelUpdate

router = APIRouter(prefix="/api/parcels", tags=["parcels"])


def _parcel_to_dict(parcel: Parcel) -> dict:
    return {
        "id": parcel.id,
        "name": parcel.name,
        "weight": parcel.weight,
        "priority": parcel.priority,
        "deadline": parcel.deadline,
        "destination": parcel.destination,
        "value": parcel.value,
        "category": parcel.category,
        "created_at": parcel.created_at.isoformat() if parcel.created_at else None,
    }


# ---------------------------------------------------------------------------
# List / Search
# ---------------------------------------------------------------------------

@router.get("", response_model=List[ParcelResponse])
def list_parcels(
    search: Optional[str] = Query(None, description="Search by name or destination"),
    priority: Optional[int] = Query(None, ge=1, le=5),
    destination: Optional[str] = Query(None),
    sort_by: Optional[str] = Query("created_at", description="Field to sort by"),
    order: Optional[str] = Query("desc", pattern="^(asc|desc)$"),
    db: Session = Depends(get_db),
):
    q = db.query(Parcel)
    if search:
        q = q.filter(
            (Parcel.name.ilike(f"%{search}%")) | (Parcel.destination.ilike(f"%{search}%"))
        )
    if priority is not None:
        q = q.filter(Parcel.priority == priority)
    if destination:
        q = q.filter(Parcel.destination.ilike(f"%{destination}%"))

    sort_col = getattr(Parcel, sort_by, Parcel.created_at)
    if order == "desc":
        q = q.order_by(sort_col.desc())
    else:
        q = q.order_by(sort_col.asc())

    return q.all()


# ---------------------------------------------------------------------------
# Delete ALL (must be before /{id} to avoid route conflict)
# ---------------------------------------------------------------------------

@router.delete("/all")
def delete_all_parcels(db: Session = Depends(get_db)):
    count = db.query(Parcel).count()
    db.query(Parcel).delete()
    db.commit()
    return {"message": f"Deleted {count} parcels."}


# ---------------------------------------------------------------------------
# Export endpoints (must be before /{id})
# ---------------------------------------------------------------------------

@router.get("/export/csv")
def export_csv(db: Session = Depends(get_db)):
    parcels = db.query(Parcel).all()
    output = io.StringIO()
    writer = csv.DictWriter(
        output,
        fieldnames=["id", "name", "weight", "priority", "deadline", "destination", "value", "category"],
    )
    writer.writeheader()
    for p in parcels:
        writer.writerow({
            "id": p.id, "name": p.name, "weight": p.weight, "priority": p.priority,
            "deadline": p.deadline, "destination": p.destination, "value": p.value,
            "category": p.category or "",
        })
    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=parcels.csv"},
    )


@router.get("/export/json")
def export_json(db: Session = Depends(get_db)):
    parcels = db.query(Parcel).all()
    data = [_parcel_to_dict(p) for p in parcels]
    return Response(
        content=json.dumps(data, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": "attachment; filename=parcels.json"},
    )


# ---------------------------------------------------------------------------
# Import endpoints (must be before /{id})
# ---------------------------------------------------------------------------

@router.post("/import/csv")
async def import_csv(file: UploadFile = File(...), db: Session = Depends(get_db)):
    content = await file.read()
    text = content.decode("utf-8")
    reader = csv.DictReader(io.StringIO(text))
    created = 0
    errors = []
    for i, row in enumerate(reader):
        try:
            parcel = Parcel(
                name=row["name"],
                weight=float(row["weight"]),
                priority=int(row["priority"]),
                deadline=row["deadline"],
                destination=row["destination"],
                value=float(row.get("value", 0)),
                category=row.get("category") or None,
                created_at=datetime.now(timezone.utc),
            )
            db.add(parcel)
            created += 1
        except Exception as e:
            errors.append({"row": i + 1, "error": str(e)})
    db.commit()
    return {"created": created, "errors": errors}


@router.post("/import/json")
async def import_json(file: UploadFile = File(...), db: Session = Depends(get_db)):
    content = await file.read()
    try:
        data = json.loads(content)
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=400, detail=f"Invalid JSON: {e}")

    if not isinstance(data, list):
        raise HTTPException(status_code=400, detail="JSON must be a list of parcel objects.")

    created = 0
    errors = []
    for i, item in enumerate(data):
        try:
            parcel = Parcel(
                name=item["name"],
                weight=float(item["weight"]),
                priority=int(item["priority"]),
                deadline=item["deadline"],
                destination=item["destination"],
                value=float(item.get("value", 0)),
                category=item.get("category"),
                created_at=datetime.now(timezone.utc),
            )
            db.add(parcel)
            created += 1
        except Exception as e:
            errors.append({"index": i, "error": str(e)})
    db.commit()
    return {"created": created, "errors": errors}


# ---------------------------------------------------------------------------
# CRUD by ID
# ---------------------------------------------------------------------------

@router.post("", response_model=ParcelResponse, status_code=201)
def create_parcel(parcel: ParcelCreate, db: Session = Depends(get_db)):
    db_parcel = Parcel(**parcel.model_dump(), created_at=datetime.now(timezone.utc))
    db.add(db_parcel)
    db.commit()
    db.refresh(db_parcel)
    return db_parcel


@router.get("/{parcel_id}", response_model=ParcelResponse)
def get_parcel(parcel_id: int, db: Session = Depends(get_db)):
    parcel = db.query(Parcel).filter(Parcel.id == parcel_id).first()
    if not parcel:
        raise HTTPException(status_code=404, detail="Parcel not found.")
    return parcel


@router.put("/{parcel_id}", response_model=ParcelResponse)
def update_parcel(parcel_id: int, update: ParcelUpdate, db: Session = Depends(get_db)):
    parcel = db.query(Parcel).filter(Parcel.id == parcel_id).first()
    if not parcel:
        raise HTTPException(status_code=404, detail="Parcel not found.")
    for field, value in update.model_dump(exclude_none=True).items():
        setattr(parcel, field, value)
    db.commit()
    db.refresh(parcel)
    return parcel


@router.delete("/{parcel_id}")
def delete_parcel(parcel_id: int, db: Session = Depends(get_db)):
    parcel = db.query(Parcel).filter(Parcel.id == parcel_id).first()
    if not parcel:
        raise HTTPException(status_code=404, detail="Parcel not found.")
    db.delete(parcel)
    db.commit()
    return {"message": f"Parcel {parcel_id} deleted."}
