"""
Nearest Neighbor TSP Approximation Algorithm
Generates delivery route using shortest-path distances from Dijkstra.
"""
import time
from typing import Dict, List, Optional

from app.algorithms.dijkstra import build_adjacency_list, dijkstra, reconstruct_path, shortest_path_between_all
from app.algorithms.knapsack import knapsack_01
from app.algorithms.sorting import run_sort


def nearest_neighbor_tsp(
    depot: str,
    destinations: List[str],
    distance_matrix: Dict[str, Dict[str, float]],
    return_to_depot: bool = True,
    path_matrix: Optional[Dict[str, Dict[str, Optional[List[str]]]]] = None,
) -> Dict:
    """
    Nearest Neighbor TSP heuristic.

    Args:
        depot: starting warehouse location name
        destinations: list of delivery location names (must visit all)
        distance_matrix: pre-computed {from: {to: distance}} from Dijkstra
        return_to_depot: whether to include return leg

    Returns:
        route, legs, total_distance, unreachable, execution_time_ms, is_complete, note
    """
    start = time.perf_counter()

    INF = float("inf")
    unvisited = set(destinations)
    route = [depot]
    legs = []
    total_distance = 0.0
    unreachable = []

    current = depot
    leg_num = 0

    while unvisited:
        # Find nearest unvisited node; tie-break alphabetically
        best_dist = INF
        best_node = None

        for candidate in sorted(unvisited):  # sorted for deterministic tie-breaking
            d = distance_matrix.get(current, {}).get(candidate, INF)
            if d < best_dist:
                best_dist = d
                best_node = candidate

        if best_node is None or best_dist == INF:
            # All remaining are unreachable
            unreachable.extend(sorted(unvisited))
            break

        leg_num += 1
        leg_path = (
            path_matrix.get(current, {}).get(best_node)
            if path_matrix
            else [current, best_node]
        ) or [current, best_node]
        legs.append({
            "leg_number": leg_num,
            "from": current,
            "to": best_node,
            "distance": round(best_dist, 4),
            "path": leg_path,
        })
        total_distance += best_dist
        route.append(best_node)
        unvisited.remove(best_node)
        current = best_node

    # Return to depot if requested
    if return_to_depot and route[-1] != depot:
        return_dist = distance_matrix.get(current, {}).get(depot, INF)
        if return_dist < INF:
            leg_num += 1
            ret_path = (
                path_matrix.get(current, {}).get(depot)
                if path_matrix
                else [current, depot]
            ) or [current, depot]
            legs.append({
                "leg_number": leg_num,
                "from": current,
                "to": depot,
                "distance": round(return_dist, 4),
                "path": ret_path,
            })
            total_distance += return_dist
            route.append(depot)
        else:
            unreachable.append(f"{current}->{depot} (return)")

    elapsed_ms = (time.perf_counter() - start) * 1000
    is_complete = len(unreachable) == 0

    note = "All destinations reachable." if is_complete else f"Could not reach: {', '.join(unreachable)}"

    return {
        "route": route,
        "legs": legs,
        "total_distance": round(total_distance, 4),
        "unreachable": unreachable,
        "execution_time_ms": round(elapsed_ms, 4),
        "is_complete": is_complete,
        "note": note,
    }


def run_full_optimization(
    parcels: List[Dict],
    capacity: float,
    sort_algorithm: str,
    sort_by: str,
    depot: str,
    locations: List[Dict],
    edges: List[Dict],
    return_to_depot: bool = True,
) -> Dict:
    """
    Full integrated workflow:
    1. Sort parcels
    2. Run Knapsack
    3. Extract unique destinations from selected parcels
    4. Build graph from locations+edges
    5. Run Dijkstra for all-pairs shortest paths
    6. Run TSP on selected destinations
    7. Return complete courier plan
    """
    timings = {}

    # Step 1: Sort
    sort_result = run_sort(sort_algorithm, parcels, sort_by, "desc")
    sorted_parcels = sort_result["sorted_parcels"]
    timings["sort_ms"] = sort_result["execution_time_ms"]

    # Step 2: Knapsack
    knapsack_result = knapsack_01(capacity, sorted_parcels)
    selected_parcels = knapsack_result["selected_parcels"]
    timings["knapsack_ms"] = knapsack_result["execution_time_ms"]

    # Step 3: Extract unique destinations and group parcels per destination
    destination_parcels: Dict[str, List[Dict]] = {}
    for p in selected_parcels:
        dest = p["destination"]
        destination_parcels.setdefault(dest, []).append(p)
    destinations = [d for d in destination_parcels.keys() if d != depot]

    # Step 4: Build graph
    adj = build_adjacency_list(locations, edges)

    # Step 5: All-pairs Dijkstra (distances + shortest paths)
    all_nodes = list(adj.keys())
    t0 = time.perf_counter()
    distance_matrix: Dict[str, Dict[str, float]] = {}
    path_matrix: Dict[str, Dict[str, Optional[List[str]]]] = {}
    for node in all_nodes:
        d_res = dijkstra(node, adj)
        distance_matrix[node] = d_res["distances"]
        path_matrix[node] = {
            target: reconstruct_path(d_res["predecessors"], node, target)
            for target in all_nodes
        }
    timings["dijkstra_ms"] = round((time.perf_counter() - t0) * 1000, 4)

    # Step 6: TSP
    if destinations:
        tsp_result = nearest_neighbor_tsp(depot, destinations, distance_matrix, return_to_depot, path_matrix)
    else:
        tsp_result = {
            "route": [depot],
            "legs": [],
            "total_distance": 0.0,
            "unreachable": [],
            "execution_time_ms": 0.0,
            "is_complete": True,
            "note": "No destinations to visit.",
        }
    timings["tsp_ms"] = tsp_result["execution_time_ms"]

    return {
        "sort_result": {
            "algorithm": sort_algorithm,
            "sort_by": sort_by,
            "total_parcels": len(parcels),
            "execution_time_ms": timings["sort_ms"],
        },
        "knapsack_result": knapsack_result,
        "route_result": tsp_result,
        "selected_parcels": selected_parcels,
        "destination_parcels": destination_parcels,
        "total_parcels": len(parcels),
        "selected_count": len(selected_parcels),
        "destinations_count": len(destinations),
        "timings": timings,
        "summary": {
            "capacity": capacity,
            "used_weight": knapsack_result["total_weight"],
            "total_value": knapsack_result["total_value"],
            "efficiency_percent": knapsack_result["efficiency_percent"],
            "total_distance": tsp_result["total_distance"],
            "stops": len(tsp_result["route"]),
            "is_complete": tsp_result["is_complete"],
        },
    }
