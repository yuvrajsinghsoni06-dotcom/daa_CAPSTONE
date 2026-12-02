"""
Benchmark API routes.
"""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import BenchmarkResult
from app.db.schemas import BenchmarkResponse

router = APIRouter(prefix="/api/benchmark", tags=["benchmark"])


class BenchmarkRunRequest(BaseModel):
    algorithms: List[str] = ["merge_sort", "quick_sort", "insertion_sort", "knapsack_01", "dijkstra", "nearest_neighbor_tsp"]
    sizes: List[int] = [10, 50, 100, 500]
    repetitions: int = 3


class SampleDataRequest(BaseModel):
    sizes: List[int] = [10, 50, 100]


@router.post("/run")
def run_benchmark(req: BenchmarkRunRequest, db: Session = Depends(get_db)):
    from app.algorithms.benchmark import (
        benchmark_dijkstra,
        benchmark_knapsack,
        benchmark_sorting,
        benchmark_tsp,
    )

    all_results = []
    errors = []

    sorting_algos = [a for a in req.algorithms if a in {"merge_sort", "quick_sort", "insertion_sort"}]
    knapsack_algos = [a for a in req.algorithms if a == "knapsack_01"]
    dijkstra_algos = [a for a in req.algorithms if a == "dijkstra"]
    tsp_algos = [a for a in req.algorithms if a == "nearest_neighbor_tsp"]

    try:
        if sorting_algos:
            results = benchmark_sorting(req.sizes, req.repetitions)
            # Filter to only requested algos
            results = [r for r in results if r["algorithm"] in sorting_algos]
            all_results.extend(results)
    except Exception as e:
        errors.append(f"sorting: {e}")

    try:
        if knapsack_algos:
            results = benchmark_knapsack(req.sizes, req.repetitions)
            all_results.extend(results)
    except Exception as e:
        errors.append(f"knapsack: {e}")

    try:
        if dijkstra_algos:
            results = benchmark_dijkstra(req.sizes, req.repetitions)
            all_results.extend(results)
    except Exception as e:
        errors.append(f"dijkstra: {e}")

    try:
        if tsp_algos:
            results = benchmark_tsp(req.sizes, req.repetitions)
            all_results.extend(results)
    except Exception as e:
        errors.append(f"tsp: {e}")

    # Persist results to DB
    from datetime import datetime, timezone
    for r in all_results:
        db_result = BenchmarkResult(
            algorithm=r["algorithm"],
            input_size=r["input_size"],
            execution_time_ms=r.get("mean_time_ms", r.get("median_time_ms", 0)),
            repetitions=r["repetitions"],
            median_time_ms=r["median_time_ms"],
            created_at=datetime.now(timezone.utc),
        )
        db.add(db_result)
    db.commit()

    return {
        "results": all_results,
        "total_runs": len(all_results),
        "errors": errors,
    }


@router.get("/history", response_model=List[BenchmarkResponse])
def get_benchmark_history(db: Session = Depends(get_db)):
    return db.query(BenchmarkResult).order_by(BenchmarkResult.created_at.desc()).all()


@router.delete("/history")
def clear_benchmark_history(db: Session = Depends(get_db)):
    count = db.query(BenchmarkResult).count()
    db.query(BenchmarkResult).delete()
    db.commit()
    return {"message": f"Cleared {count} benchmark records."}


@router.post("/sample-data")
def generate_sample_benchmark_data(req: SampleDataRequest):
    from app.algorithms.benchmark import generate_graph_dataset, generate_parcel_dataset

    return {
        "parcel_datasets": {
            str(size): {
                "count": size,
                "sample": generate_parcel_dataset(size)[:3],
            }
            for size in req.sizes
        },
        "graph_datasets": {
            str(size): {
                "node_count": size,
                "edge_count": len(generate_graph_dataset(size)["edges"]),
            }
            for size in req.sizes
        },
    }
