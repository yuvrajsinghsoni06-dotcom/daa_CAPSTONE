"""
Performance Benchmarking Module
Generates test datasets and measures algorithm execution times.
"""
import random
import statistics
import time
from typing import Dict, List


DESTINATIONS = [
    "Downtown Hub", "Airport Terminal", "North District", "South Market",
    "East Side", "West End", "Central Plaza", "Harbor Front",
    "University Campus", "Industrial Zone", "Suburban Area", "Mall Complex",
    "Hospital District", "Tech Park", "Old Town",
]

CATEGORIES = ["Electronics", "Clothing", "Food", "Medical", "Documents", "Fragile", "Oversized", "Standard"]


def generate_parcel_dataset(size: int, seed: int = 42) -> List[Dict]:
    """Generate reproducible parcel dataset of given size."""
    rng = random.Random(seed)
    parcels = []
    for i in range(size):
        parcels.append({
            "id": i + 1,
            "name": f"Package-{i+1:04d}",
            "weight": round(rng.uniform(0.1, 30.0), 2),
            "priority": rng.randint(1, 5),
            "deadline": f"2024-{rng.randint(1,12):02d}-{rng.randint(1,28):02d}",
            "destination": rng.choice(DESTINATIONS),
            "value": round(rng.uniform(5.0, 500.0), 2),
            "category": rng.choice(CATEGORIES),
        })
    return parcels


def generate_graph_dataset(n_nodes: int, seed: int = 42) -> Dict:
    """Generate connected graph with n_nodes locations and edges."""
    rng = random.Random(seed)
    locations = []
    for i in range(n_nodes):
        locations.append({
            "name": f"Node-{i}",
            "is_depot": i == 0,
            "x_coord": round(rng.uniform(0, 100), 2),
            "y_coord": round(rng.uniform(0, 100), 2),
        })

    edges = []
    # Ensure connectivity: chain
    for i in range(1, n_nodes):
        edges.append({
            "from_location": f"Node-{i-1}",
            "to_location": f"Node-{i}",
            "distance": round(rng.uniform(1.0, 20.0), 2),
            "is_directed": False,
        })

    # Add extra random edges
    extra = min(n_nodes * 2, n_nodes * (n_nodes - 1) // 2)
    for _ in range(extra):
        a = rng.randint(0, n_nodes - 1)
        b = rng.randint(0, n_nodes - 1)
        if a != b:
            edges.append({
                "from_location": f"Node-{a}",
                "to_location": f"Node-{b}",
                "distance": round(rng.uniform(1.0, 20.0), 2),
                "is_directed": False,
            })

    return {"locations": locations, "edges": edges}


def benchmark_sorting(sizes: List[int], repetitions: int = 3) -> List[Dict]:
    """Benchmark all three sorting algorithms across dataset sizes."""
    from app.algorithms.sorting import run_merge_sort, run_quick_sort, run_insertion_sort

    results = []
    for size in sizes:
        dataset = generate_parcel_dataset(size)
        for algo_name, runner in [
            ("merge_sort", run_merge_sort),
            ("quick_sort", run_quick_sort),
            ("insertion_sort", run_insertion_sort),
        ]:
            times = []
            for _ in range(repetitions):
                data_copy = list(dataset)
                t0 = time.perf_counter()
                runner(data_copy, "priority", "desc")
                times.append((time.perf_counter() - t0) * 1000)

            results.append({
                "algorithm": algo_name,
                "input_size": size,
                "times_ms": [round(t, 4) for t in times],
                "median_time_ms": round(statistics.median(times), 4),
                "mean_time_ms": round(statistics.mean(times), 4),
                "min_time_ms": round(min(times), 4),
                "max_time_ms": round(max(times), 4),
                "repetitions": repetitions,
            })
    return results


def benchmark_knapsack(sizes: List[int], repetitions: int = 3) -> List[Dict]:
    """Benchmark knapsack for different number of items."""
    from app.algorithms.knapsack import knapsack_01

    results = []
    for size in sizes:
        dataset = generate_parcel_dataset(size)
        times = []
        for _ in range(repetitions):
            t0 = time.perf_counter()
            knapsack_01(50.0, list(dataset))
            times.append((time.perf_counter() - t0) * 1000)

        results.append({
            "algorithm": "knapsack_01",
            "input_size": size,
            "times_ms": [round(t, 4) for t in times],
            "median_time_ms": round(statistics.median(times), 4),
            "mean_time_ms": round(statistics.mean(times), 4),
            "min_time_ms": round(min(times), 4),
            "max_time_ms": round(max(times), 4),
            "repetitions": repetitions,
        })
    return results


def benchmark_dijkstra(node_counts: List[int], repetitions: int = 3) -> List[Dict]:
    """Benchmark Dijkstra on graphs of different sizes."""
    from app.algorithms.dijkstra import build_adjacency_list, dijkstra

    results = []
    for n in node_counts:
        graph = generate_graph_dataset(n)
        adj = build_adjacency_list(graph["locations"], graph["edges"])
        source = "Node-0"
        times = []
        for _ in range(repetitions):
            t0 = time.perf_counter()
            dijkstra(source, adj)
            times.append((time.perf_counter() - t0) * 1000)

        results.append({
            "algorithm": "dijkstra",
            "input_size": n,
            "times_ms": [round(t, 4) for t in times],
            "median_time_ms": round(statistics.median(times), 4),
            "mean_time_ms": round(statistics.mean(times), 4),
            "min_time_ms": round(min(times), 4),
            "max_time_ms": round(max(times), 4),
            "repetitions": repetitions,
        })
    return results


def benchmark_tsp(point_counts: List[int], repetitions: int = 3) -> List[Dict]:
    """Benchmark Nearest Neighbor TSP."""
    from app.algorithms.dijkstra import build_adjacency_list, shortest_path_between_all
    from app.algorithms.tsp import nearest_neighbor_tsp

    results = []
    for n in point_counts:
        graph = generate_graph_dataset(n)
        adj = build_adjacency_list(graph["locations"], graph["edges"])
        all_nodes = [loc["name"] for loc in graph["locations"]]
        matrix = shortest_path_between_all(all_nodes, adj)
        depot = "Node-0"
        destinations = all_nodes[1:]

        times = []
        for _ in range(repetitions):
            t0 = time.perf_counter()
            nearest_neighbor_tsp(depot, destinations, matrix, True)
            times.append((time.perf_counter() - t0) * 1000)

        results.append({
            "algorithm": "nearest_neighbor_tsp",
            "input_size": n,
            "times_ms": [round(t, 4) for t in times],
            "median_time_ms": round(statistics.median(times), 4),
            "mean_time_ms": round(statistics.mean(times), 4),
            "min_time_ms": round(min(times), 4),
            "max_time_ms": round(max(times), 4),
            "repetitions": repetitions,
        })
    return results
