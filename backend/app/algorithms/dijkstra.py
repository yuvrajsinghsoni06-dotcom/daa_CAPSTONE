"""
Dijkstra's Shortest Path Algorithm
Handles weighted graphs (no negative weights).
"""
import heapq
import time
from typing import Dict, List, Optional, Tuple


def build_adjacency_list(
    locations: List[Dict],
    edges: List[Dict],
) -> Dict[str, List[Tuple[str, float]]]:
    """
    Build adjacency list from locations and edges.
    Undirected edges are added in both directions.
    """
    adj: Dict[str, List[Tuple[str, float]]] = {loc["name"]: [] for loc in locations}

    for edge in edges:
        frm = edge["from_location"]
        to = edge["to_location"]
        dist = float(edge["distance"])

        if frm not in adj:
            adj[frm] = []
        if to not in adj:
            adj[to] = []

        adj[frm].append((to, dist))
        if not edge.get("is_directed", False):
            adj[to].append((frm, dist))

    return adj


def dijkstra(
    source: str,
    adj: Dict[str, List[Tuple[str, float]]],
    target: Optional[str] = None,
) -> Dict:
    """
    Run Dijkstra's algorithm from source.

    Returns:
        distances: {node: shortest_distance}
        predecessors: {node: previous_node}
        visited_order: list of nodes in settlement order
        steps: list of step dicts for visualization
    """
    # Validate no negative weights
    for node, neighbors in adj.items():
        for _, w in neighbors:
            if w < 0:
                raise ValueError(f"Negative edge weight detected near node '{node}'. Dijkstra requires non-negative weights.")

    INF = float("inf")
    distances: Dict[str, float] = {node: INF for node in adj}
    predecessors: Dict[str, Optional[str]] = {node: None for node in adj}

    if source not in distances:
        raise ValueError(f"Source node '{source}' not found in graph.")

    distances[source] = 0.0
    heap = [(0.0, source)]
    visited = set()
    visited_order = []
    steps = []
    step_num = 0

    while heap:
        curr_dist, curr_node = heapq.heappop(heap)

        if curr_node in visited:
            continue
        visited.add(curr_node)
        visited_order.append(curr_node)
        step_num += 1

        steps.append({
            "step": step_num,
            "node": curr_node,
            "distance": round(curr_dist, 4),
            "action": "settled",
        })

        if target and curr_node == target:
            break

        for neighbor, weight in adj.get(curr_node, []):
            if neighbor in visited:
                continue
            new_dist = curr_dist + weight
            if new_dist < distances[neighbor]:
                distances[neighbor] = new_dist
                predecessors[neighbor] = curr_node
                heapq.heappush(heap, (new_dist, neighbor))
                steps.append({
                    "step": step_num,
                    "node": neighbor,
                    "distance": round(new_dist, 4),
                    "action": "relaxed",
                    "via": curr_node,
                })

    return {
        "distances": distances,
        "predecessors": predecessors,
        "visited_order": visited_order,
        "steps": steps,
    }


def reconstruct_path(predecessors: Dict, source: str, target: str) -> Optional[List[str]]:
    """Reconstruct the shortest path from source to target using predecessors."""
    if predecessors.get(target) is None and target != source:
        return None  # unreachable

    path = []
    current = target
    while current is not None:
        path.append(current)
        current = predecessors.get(current)

    path.reverse()
    if path[0] != source:
        return None  # disconnected
    return path


def run_dijkstra(
    source: str,
    locations: List[Dict],
    edges: List[Dict],
    target: Optional[str] = None,
) -> Dict:
    """Full Dijkstra run with timing and path reconstruction."""
    start = time.perf_counter()

    adj = build_adjacency_list(locations, edges)

    result = dijkstra(source, adj, target)
    distances = result["distances"]
    predecessors = result["predecessors"]
    steps = result["steps"]
    visited_order = result["visited_order"]

    # Build unreachable list
    unreachable = [n for n, d in distances.items() if d == float("inf")]

    # Reconstruct path to target if requested
    path = None
    path_distance = None
    if target:
        path = reconstruct_path(predecessors, source, target)
        if path:
            path_distance = round(distances[target], 4)

    elapsed_ms = (time.perf_counter() - start) * 1000

    # Convert distances for JSON (replace inf with None)
    dist_serializable = {k: (round(v, 4) if v != float("inf") else None) for k, v in distances.items()}

    return {
        "source": source,
        "target": target,
        "distances": dist_serializable,
        "path": path,
        "path_distance": path_distance,
        "unreachable": unreachable,
        "visited_order": visited_order,
        "execution_time_ms": round(elapsed_ms, 4),
        "steps": steps,
        "complexity": {
            "time": "O((V + E) log V)",
            "space": "O(V + E)",
            "note": "Uses adjacency list and binary min-heap (heapq)",
        },
    }


def shortest_path_between_all(
    locations: List[str],
    adj: Dict[str, List[Tuple[str, float]]],
) -> Dict[str, Dict[str, float]]:
    """
    Run Dijkstra from every location to build a full distance matrix.
    Used by TSP nearest-neighbor heuristic.
    Returns {from_node: {to_node: distance}} with inf for unreachable.
    """
    matrix: Dict[str, Dict[str, float]] = {}
    for loc in locations:
        result = dijkstra(loc, adj)
        matrix[loc] = result["distances"]
    return matrix
