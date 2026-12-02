"""
Locations and Edges CRUD API routes.
"""
import json
import os
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import Edge, Location
from app.db.schemas import EdgeCreate, EdgeResponse, LocationCreate, LocationResponse, LocationUpdate

router = APIRouter(tags=["locations"])

# ---------------------------------------------------------------------------
# Location endpoints
# ---------------------------------------------------------------------------

@router.get("/api/locations", response_model=List[LocationResponse])
def list_locations(db: Session = Depends(get_db)):
    return db.query(Location).all()


@router.post("/api/locations", response_model=LocationResponse, status_code=201)
def create_location(location: LocationCreate, db: Session = Depends(get_db)):
    existing = db.query(Location).filter(Location.name == location.name).first()
    if existing:
        raise HTTPException(status_code=409, detail=f"Location '{location.name}' already exists.")
    if location.is_depot:
        db.query(Location).update({Location.is_depot: False})
    db_loc = Location(**location.model_dump())
    db.add(db_loc)
    db.commit()
    db.refresh(db_loc)
    return db_loc


@router.delete("/api/locations/all")
def delete_all_locations(db: Session = Depends(get_db)):
    edge_count = db.query(Edge).count()
    loc_count = db.query(Location).count()
    db.query(Edge).delete()
    db.query(Location).delete()
    db.commit()
    return {"message": f"Deleted {loc_count} locations and {edge_count} edges."}


@router.get("/api/locations/{location_id}", response_model=LocationResponse)
def get_location(location_id: int, db: Session = Depends(get_db)):
    loc = db.query(Location).filter(Location.id == location_id).first()
    if not loc:
        raise HTTPException(status_code=404, detail="Location not found.")
    return loc


@router.put("/api/locations/{location_id}", response_model=LocationResponse)
def update_location(location_id: int, update: LocationUpdate, db: Session = Depends(get_db)):
    loc = db.query(Location).filter(Location.id == location_id).first()
    if not loc:
        raise HTTPException(status_code=404, detail="Location not found.")
    data = update.model_dump(exclude_none=True)
    if data.get("is_depot") is True:
        db.query(Location).filter(Location.id != location_id).update({Location.is_depot: False})
    for field, value in data.items():
        setattr(loc, field, value)
    db.commit()
    db.refresh(loc)
    return loc


@router.delete("/api/locations/{location_id}")
def delete_location(location_id: int, db: Session = Depends(get_db)):
    loc = db.query(Location).filter(Location.id == location_id).first()
    if not loc:
        raise HTTPException(status_code=404, detail="Location not found.")
    db.query(Edge).filter(
        (Edge.from_location == loc.name) | (Edge.to_location == loc.name)
    ).delete(synchronize_session=False)
    db.delete(loc)
    db.commit()
    return {"message": f"Location {location_id} deleted."}


# ---------------------------------------------------------------------------
# Edge endpoints
# ---------------------------------------------------------------------------

@router.get("/api/edges", response_model=List[EdgeResponse])
def list_edges(db: Session = Depends(get_db)):
    return db.query(Edge).all()


@router.post("/api/edges", response_model=EdgeResponse, status_code=201)
def create_edge(edge: EdgeCreate, db: Session = Depends(get_db)):
    if edge.from_location == edge.to_location:
        raise HTTPException(status_code=400, detail="Source and destination location cannot be the same.")
    db_edge = Edge(**edge.model_dump())
    db.add(db_edge)
    db.commit()
    db.refresh(db_edge)
    return db_edge


@router.delete("/api/edges/{edge_id}")
def delete_edge(edge_id: int, db: Session = Depends(get_db)):
    edge = db.query(Edge).filter(Edge.id == edge_id).first()
    if not edge:
        raise HTTPException(status_code=404, detail="Edge not found.")
    db.delete(edge)
    db.commit()
    return {"message": f"Edge {edge_id} deleted."}


# ---------------------------------------------------------------------------
# Graph endpoints
# ---------------------------------------------------------------------------

@router.get("/api/graph")
def get_graph(db: Session = Depends(get_db)):
    locations = db.query(Location).all()
    edges = db.query(Edge).all()
    return {
        "locations": [
            {"id": l.id, "name": l.name, "is_depot": l.is_depot, "x_coord": l.x_coord, "y_coord": l.y_coord}
            for l in locations
        ],
        "edges": [
            {"id": e.id, "from_location": e.from_location, "to_location": e.to_location,
             "distance": e.distance, "is_directed": e.is_directed}
            for e in edges
        ],
        "location_count": len(locations),
        "edge_count": len(edges),
    }


@router.post("/api/graph/sample")
def load_sample_network(db: Session = Depends(get_db)):
    """Load sample road network from data/samples/sample_network.json."""
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
    sample_path = os.path.join(base_dir, "data", "samples", "sample_network.json")

    if not os.path.exists(sample_path):
        raise HTTPException(status_code=404, detail="sample_network.json not found.")

    with open(sample_path, "r") as f:
        network = json.load(f)

    # Clear existing
    db.query(Edge).delete()
    db.query(Location).delete()
    db.commit()

    loc_map = {}
    for loc_data in network.get("locations", []):
        loc = Location(
            name=loc_data["name"],
            is_depot=loc_data.get("is_depot", False),
            x_coord=loc_data.get("x_coord", 0.0),
            y_coord=loc_data.get("y_coord", 0.0),
        )
        db.add(loc)
        db.flush()
        loc_map[loc.name] = loc.id

    for edge_data in network.get("edges", []):
        edge = Edge(
            from_location=edge_data["from_location"],
            to_location=edge_data["to_location"],
            distance=edge_data["distance"],
            is_directed=edge_data.get("is_directed", False),
        )
        db.add(edge)

    db.commit()
    return {
        "message": "Sample network loaded.",
        "locations": len(network.get("locations", [])),
        "edges": len(network.get("edges", [])),
    }
