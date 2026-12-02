"""
Mini-Courier Planner - FastAPI Application Entry Point.
"""
import json
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import algorithms, benchmark, locations, parcels
from app.db.database import SessionLocal, create_tables
from app.db.models import Edge, Location, Parcel


def seed_initial_data():
    """Seed sample parcels and road network if database is completely empty."""
    db = SessionLocal()
    try:
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        samples_dir = os.path.join(base_dir, "data", "samples")

        if db.query(Parcel).count() == 0:
            small_parcels_path = os.path.join(samples_dir, "small_parcels.json")
            if os.path.exists(small_parcels_path):
                with open(small_parcels_path, "r", encoding="utf-8") as f:
                    items = json.load(f)
                for item in items:
                    db.add(Parcel(**item))
                db.commit()

        if db.query(Location).count() == 0:
            network_path = os.path.join(samples_dir, "sample_network.json")
            if os.path.exists(network_path):
                with open(network_path, "r", encoding="utf-8") as f:
                    net = json.load(f)
                for loc in net.get("locations", []):
                    db.add(Location(**loc))
                for edge in net.get("edges", []):
                    db.add(Edge(**edge))
                db.commit()
    except Exception as e:
        db.rollback()
        print(f"Warning: Could not seed initial data: {e}")
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_tables()
    seed_initial_data()
    yield


app = FastAPI(
    title="Mini-Courier Planner API",
    description="Intelligent Parcel Packing and Route Optimization System (DAA Capstone - K.R. Mangalam University)",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS configuration
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={"detail": "Validation error", "errors": jsonable_encoder(exc.errors())},
    )


@app.exception_handler(ValueError)
async def value_error_handler(request: Request, exc: ValueError):
    return JSONResponse(
        status_code=400,
        content={"detail": str(exc)},
    )


# Register routers
app.include_router(parcels.router)
app.include_router(locations.router)
app.include_router(algorithms.router)
app.include_router(benchmark.router)


@app.get("/")
def root():
    return {
        "name": "Mini-Courier Planner API",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}
