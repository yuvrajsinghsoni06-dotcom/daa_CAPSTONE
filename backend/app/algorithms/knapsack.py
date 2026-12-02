"""
0/1 Knapsack Dynamic Programming Algorithm
Selects parcels to maximize total value within a weight capacity.
"""
import time
from typing import Dict, List


def _choose_scale(capacity: float, parcels: List[Dict]) -> int:
    """Choose smallest power-of-10 scale (1, 10, or 100) that preserves precision."""
    vals = [capacity] + [float(p["weight"]) for p in parcels]
    if all(abs(v - round(v)) < 1e-9 for v in vals):
        return 1
    if all(abs(v * 10 - round(v * 10)) < 1e-9 for v in vals):
        return 10
    return 100


def knapsack_01(
    capacity: float,
    parcels: List[Dict],
) -> Dict:
    """
    0/1 Knapsack DP.

    Args:
        capacity: Maximum weight the courier can carry (kg).
        parcels: List of parcel dicts with at least 'weight' and 'value' fields.

    Returns:
        selected_parcels, rejected_parcels, total_value, optimal_value, total_weight,
        remaining_capacity, efficiency_percent, dp_table, dp_col_weights,
        backtrack_steps, execution_time_ms, steps, complexity.
    """
    start = time.perf_counter()

    n = len(parcels)
    if capacity < 0:
        raise ValueError("Capacity cannot be negative.")
    for p in parcels:
        if p.get("weight", 0) <= 0:
            raise ValueError(f"Parcel '{p.get('name', 'unknown')}' has invalid non-positive weight: {p.get('weight')}")
        if p.get("value", 0) < 0:
            raise ValueError(f"Parcel '{p.get('name', 'unknown')}' has negative value: {p.get('value')}")

    if n == 0 or capacity == 0:
        elapsed = (time.perf_counter() - start) * 1000
        return {
            "selected_parcels": [],
            "rejected_parcels": parcels,
            "total_value": 0.0,
            "optimal_value": 0.0,
            "total_weight": 0.0,
            "remaining_capacity": float(capacity),
            "efficiency_percent": 0.0,
            "dp_table": [],
            "dp_col_weights": [],
            "backtrack_steps": [],
            "execution_time_ms": round(elapsed, 4),
            "steps": [],
            "complexity": {
                "time": "O(n * W)",
                "space": "O(n * W)",
                "note": "n = number of parcels, W = scaled capacity",
            },
        }

    scale = _choose_scale(capacity, parcels)
    W = int(round(capacity * scale))
    # Cap DP table width at 20,000 columns to prevent OOM on huge capacities
    if W > 20000 and scale > 1:
        scale = 1
        W = int(round(capacity))

    weights = [int(round(float(p["weight"]) * scale)) for p in parcels]
    values = [float(p["value"]) for p in parcels]

    # Build DP table: (n+1) x (W+1)
    dp = [[0.0] * (W + 1) for _ in range(n + 1)]
    steps = []

    for i in range(1, n + 1):
        wi = weights[i - 1]
        vi = values[i - 1]
        prev_row = dp[i - 1]
        curr_row = dp[i]
        for w in range(W + 1):
            if wi > w:
                curr_row[w] = prev_row[w]
            else:
                include = prev_row[w - wi] + vi
                exclude = prev_row[w]
                curr_row[w] = include if include > exclude else exclude

        if i <= 15:
            steps.append({
                "step": i,
                "parcel": parcels[i - 1].get("name", f"Parcel {i}"),
                "weight": parcels[i - 1]["weight"],
                "value": vi,
                "action": "evaluated",
                "best_value_so_far": round(curr_row[W], 2),
            })

    # Backtrack from dp[n][W] to find selected items
    selected_indices = set()
    backtrack_steps = []
    w = W
    for i in range(n, 0, -1):
        parcel_name = parcels[i - 1].get("name", f"Parcel {i}")
        if dp[i][w] != dp[i - 1][w]:
            selected_indices.add(i - 1)
            backtrack_steps.append({
                "item": parcel_name,
                "weight": parcels[i - 1]["weight"],
                "value": values[i - 1],
                "decision": "selected",
                "remaining_capacity": round((w - weights[i - 1]) / scale, 2),
            })
            w -= weights[i - 1]
        else:
            backtrack_steps.append({
                "item": parcel_name,
                "weight": parcels[i - 1]["weight"],
                "value": values[i - 1],
                "decision": "rejected",
                "remaining_capacity": round(w / scale, 2),
            })

    selected = [parcels[i] for i in range(n) if i in selected_indices]
    rejected = [parcels[i] for i in range(n) if i not in selected_indices]

    total_weight = sum(float(p["weight"]) for p in selected)
    total_value = sum(float(p["value"]) for p in selected)
    remaining = capacity - total_weight
    efficiency = (total_weight / capacity * 100) if capacity > 0 else 0.0

    # Sample up to 20 columns evenly across 0..W, always including W
    max_cols = 20
    if W + 1 <= max_cols:
        col_indices = list(range(W + 1))
    else:
        col_indices = sorted(set(
            [int(round(k * W / (max_cols - 1))) for k in range(max_cols - 1)] + [W]
        ))

    max_rows = 20
    dp_sample = [
        [round(row[c], 2) for c in col_indices]
        for row in dp[:max_rows + 1]
    ]
    dp_col_weights = [round(c / scale, 2) for c in col_indices]

    elapsed_ms = (time.perf_counter() - start) * 1000

    return {
        "selected_parcels": selected,
        "rejected_parcels": rejected,
        "total_value": round(total_value, 2),
        "optimal_value": round(total_value, 2),
        "total_weight": round(total_weight, 2),
        "remaining_capacity": round(remaining, 2),
        "efficiency_percent": round(efficiency, 2),
        "dp_table": dp_sample,
        "dp_col_weights": dp_col_weights,
        "backtrack_steps": backtrack_steps,
        "execution_time_ms": round(elapsed_ms, 4),
        "steps": steps,
        "complexity": {
            "time": "O(n * W)",
            "space": "O(n * W)",
            "note": "n = number of parcels, W = scaled capacity",
        },
    }
