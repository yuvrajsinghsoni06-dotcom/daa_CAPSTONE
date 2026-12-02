"""
SQLAlchemy ORM models for Mini-Courier Planner.
"""
from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, Integer, String
from app.db.database import Base


def _utcnow():
    return datetime.now(timezone.utc)


class Parcel(Base):
    __tablename__ = "parcels"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    weight = Column(Float, nullable=False)
    priority = Column(Integer, nullable=False, default=1)  # 1-5
    deadline = Column(String, nullable=False)              # ISO date string
    destination = Column(String, nullable=False)
    value = Column(Float, nullable=False, default=0.0)
    category = Column(String, nullable=True)
    created_at = Column(DateTime, default=_utcnow)


class Location(Base):
    __tablename__ = "locations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False, index=True)
    is_depot = Column(Boolean, default=False)
    x_coord = Column(Float, default=0.0)
    y_coord = Column(Float, default=0.0)


class Edge(Base):
    __tablename__ = "edges"

    id = Column(Integer, primary_key=True, index=True)
    from_location = Column(String, nullable=False)
    to_location = Column(String, nullable=False)
    distance = Column(Float, nullable=False)
    is_directed = Column(Boolean, default=False)


class BenchmarkResult(Base):
    __tablename__ = "benchmark_results"

    id = Column(Integer, primary_key=True, index=True)
    algorithm = Column(String, nullable=False)
    input_size = Column(Integer, nullable=False)
    execution_time_ms = Column(Float, nullable=False)
    repetitions = Column(Integer, nullable=False, default=1)
    median_time_ms = Column(Float, nullable=False)
    created_at = Column(DateTime, default=_utcnow)
