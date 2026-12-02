"""
Pydantic schemas for request/response validation.
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, field_validator


# ---------------------------------------------------------------------------
# Parcel schemas
# ---------------------------------------------------------------------------

class ParcelCreate(BaseModel):
    name: str = Field(..., min_length=1)
    weight: float = Field(..., gt=0)
    priority: int = Field(..., ge=1, le=5)
    deadline: str  # ISO date string YYYY-MM-DD
    destination: str = Field(..., min_length=1)
    value: float = Field(0.0, ge=0)
    category: Optional[str] = None

    @field_validator("deadline")
    @classmethod
    def validate_deadline(cls, v: str) -> str:
        from datetime import date
        try:
            date.fromisoformat(v)
        except ValueError:
            raise ValueError("deadline must be a valid ISO date (YYYY-MM-DD)")
        return v


class ParcelUpdate(BaseModel):
    name: Optional[str] = None
    weight: Optional[float] = Field(None, gt=0)
    priority: Optional[int] = Field(None, ge=1, le=5)
    deadline: Optional[str] = None
    destination: Optional[str] = None
    value: Optional[float] = Field(None, ge=0)
    category: Optional[str] = None


class ParcelResponse(BaseModel):
    id: int
    name: str
    weight: float
    priority: int
    deadline: str
    destination: str
    value: float
    category: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Location schemas
# ---------------------------------------------------------------------------

class LocationCreate(BaseModel):
    name: str = Field(..., min_length=1)
    is_depot: bool = False
    x_coord: float = 0.0
    y_coord: float = 0.0


class LocationUpdate(BaseModel):
    name: Optional[str] = None
    is_depot: Optional[bool] = None
    x_coord: Optional[float] = None
    y_coord: Optional[float] = None


class LocationResponse(BaseModel):
    id: int
    name: str
    is_depot: bool
    x_coord: float
    y_coord: float

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Edge schemas
# ---------------------------------------------------------------------------

class EdgeCreate(BaseModel):
    from_location: str = Field(..., min_length=1)
    to_location: str = Field(..., min_length=1)
    distance: float = Field(..., gt=0)
    is_directed: bool = False


class EdgeResponse(BaseModel):
    id: int
    from_location: str
    to_location: str
    distance: float
    is_directed: bool

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Benchmark schemas
# ---------------------------------------------------------------------------

class BenchmarkResultCreate(BaseModel):
    algorithm: str
    input_size: int
    execution_time_ms: float
    repetitions: int = 1
    median_time_ms: float


class BenchmarkResponse(BaseModel):
    id: int
    algorithm: str
    input_size: int
    execution_time_ms: float
    repetitions: int
    median_time_ms: float
    created_at: datetime

    model_config = {"from_attributes": True}
