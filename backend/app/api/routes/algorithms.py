"""
Algorithm API routes: sort, knapsack, dijkstra, tsp, optimize, stats.
"""
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import BenchmarkResult, Edge, Location, Parcel

router = APIRouter(prefix="/api/algorithms", tags=["algorithms"])


# ---------------------------------------------------------------------------
# Request schemas
# ---------------------------------------------------------------------------

class SortRequest(BaseModel):
    algorithm: str  # merge | quick | insertion
    parcels: List[Dict[str, Any]]
    sort_by: str = "priority"  # priority | deadline | weight | value
    order: str = "desc"  # asc | desc


class KnapsackRequest(BaseModel):
    capacity: float
    parcels: List[Dict[str, Any]]


class GraphData(BaseModel):
    locations: List[Dict[str, Any]]
    edges: List[Dict[str, Any]]


class DijkstraRequest(BaseModel):
    source: str
    target: Optional[str] = None
    graph: GraphData


class TSPRequest(BaseModel):
    depot: str
    destinations: List[str]
    graph: GraphData
    return_to_depot: bool = True


class OptimizeRequest(BaseModel):
    capacity: float = 50.0
    sort_algorithm: str = "merge"
    sort_by: str = "priority"
    depot: Optional[str] = None
    return_to_depot: bool = True


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.post("/sort")
def run_sort(req: SortRequest):
    from app.algorithms.sorting import run_sort as _run_sort
    valid_algos = {"merge", "quick", "insertion"}
    valid_sort_by = {"priority", "deadline", "weight", "value", "name"}
    valid_orders = {"asc", "desc"}

    if req.algorithm not in valid_algos:
        raise HTTPException(400, f"algorithm must be one of {valid_algos}")
    if req.sort_by not in valid_sort_by:
        raise HTTPException(400, f"sort_by must be one of {valid_sort_by}")
    if req.order not in valid_orders:
        raise HTTPException(400, f"order must be one of {valid_orders}")

    try:
        result = _run_sort(req.algorithm, req.parcels, req.sort_by, req.order)
    except Exception as e:
        raise HTTPException(500, str(e))

    return result


@router.post("/knapsack")
def run_knapsack(req: KnapsackRequest):
    from app.algorithms.knapsack import knapsack_01

    if req.capacity <= 0:
        raise HTTPException(400, "capacity must be positive.")
    if not req.parcels:
        raise HTTPException(400, "parcels list is empty.")

    try:
        result = knapsack_01(req.capacity, req.parcels)
    except Exception as e:
        raise HTTPException(500, str(e))

    return result


@router.post("/dijkstra")
def run_dijkstra(req: DijkstraRequest):
    from app.algorithms.dijkstra import run_dijkstra as _run_dijkstra

    if not req.graph.locations:
        raise HTTPException(400, "Graph must have at least one location.")

    try:
        result = _run_dijkstra(
            req.source,
            [loc for loc in req.graph.locations],
            [edge for edge in req.graph.edges],
            req.target,
        )
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:
        raise HTTPException(500, str(e))

    return result


@router.post("/tsp")
def run_tsp(req: TSPRequest):
    from app.algorithms.dijkstra import build_adjacency_list, dijkstra, reconstruct_path
    from app.algorithms.tsp import nearest_neighbor_tsp

    if not req.destinations:
        raise HTTPException(400, "destinations list is empty.")

    try:
        adj = build_adjacency_list(req.graph.locations, req.graph.edges)
        all_nodes = list(adj.keys())
        matrix = {}
        path_matrix = {}
        for node in all_nodes:
            d_res = dijkstra(node, adj)
            matrix[node] = d_res["distances"]
            path_matrix[node] = {
                target: reconstruct_path(d_res["predecessors"], node, target)
                for target in all_nodes
            }
        result = nearest_neighbor_tsp(req.depot, req.destinations, matrix, req.return_to_depot, path_matrix)
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:
        raise HTTPException(500, str(e))

    return result


@router.post("/optimize")
def run_optimize(req: OptimizeRequest, db: Session = Depends(get_db)):
    from app.algorithms.tsp import run_full_optimization

    # Load data from DB
    parcels_db = db.query(Parcel).all()
    locations_db = db.query(Location).all()
    edges_db = db.query(Edge).all()

    if not parcels_db:
        raise HTTPException(400, "No parcels in database. Add parcels first.")
    if not locations_db:
        raise HTTPException(400, "No locations in database. Load a network first.")

    parcels = [
        {
            "id": p.id, "name": p.name, "weight": p.weight, "priority": p.priority,
            "deadline": p.deadline, "destination": p.destination, "value": p.value,
            "category": p.category,
        }
        for p in parcels_db
    ]
    locations = [
        {"name": l.name, "is_depot": l.is_depot, "x_coord": l.x_coord, "y_coord": l.y_coord}
        for l in locations_db
    ]
    edges = [
        {"from_location": e.from_location, "to_location": e.to_location,
         "distance": e.distance, "is_directed": e.is_directed}
        for e in edges_db
    ]

    # Determine depot
    depot = req.depot
    if not depot:
        depot_loc = next((l for l in locations_db if l.is_depot), None)
        if not depot_loc:
            depot_loc = locations_db[0]
        depot = depot_loc.name

    try:
        result = run_full_optimization(
            parcels, req.capacity, req.sort_algorithm, req.sort_by,
            depot, locations, edges, req.return_to_depot,
        )
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:
        raise HTTPException(500, str(e))

    return result


@router.get("/stats")
def get_stats(db: Session = Depends(get_db)):
    total_parcels = db.query(Parcel).count()
    total_locations = db.query(Location).count()
    total_edges = db.query(Edge).count()
    total_benchmarks = db.query(BenchmarkResult).count()

    # Priority distribution
    priority_dist = {}
    for i in range(1, 6):
        count = db.query(Parcel).filter(Parcel.priority == i).count()
        priority_dist[str(i)] = count

    # Top destinations
    from sqlalchemy import func
    top_dest = (
        db.query(Parcel.destination, func.count(Parcel.id).label("count"))
        .group_by(Parcel.destination)
        .order_by(func.count(Parcel.id).desc())
        .limit(5)
        .all()
    )

    depot_loc = db.query(Location).filter(Location.is_depot == True).first()

    return {
        "total_parcels": total_parcels,
        "total_locations": total_locations,
        "total_edges": total_edges,
        "total_benchmarks": total_benchmarks,
        "priority_distribution": priority_dist,
        "top_destinations": [{"destination": d, "count": c} for d, c in top_dest],
        "depot": depot_loc.name if depot_loc else None,
        "has_network": total_locations > 0,
    }
