"""
Sorting Algorithms for Parcel Prioritization
Implements: Merge Sort, Quick Sort, Insertion Sort
All return (sorted_list, trace_steps, execution_time_ms) as specified.
"""
import time
from typing import List, Dict, Any, Tuple


# ---------------------------------------------------------------------------
# Complexity metadata
# ---------------------------------------------------------------------------
COMPLEXITY_INFO = {
    "merge_sort": {
        "name": "Merge Sort",
        "time_best": "O(n log n)",
        "time_average": "O(n log n)",
        "time_worst": "O(n log n)",
        "space": "O(n)",
        "stable": True,
        "description": "Divide-and-conquer algorithm that recursively splits the list, sorts each half, and merges.",
    },
    "quick_sort": {
        "name": "Quick Sort",
        "time_best": "O(n log n)",
        "time_average": "O(n log n)",
        "time_worst": "O(n²)",
        "space": "O(log n)",
        "stable": False,
        "description": "Partition-based algorithm using median-of-three pivot; average O(n log n), worst O(n²).",
    },
    "insertion_sort": {
        "name": "Insertion Sort",
        "time_best": "O(n)",
        "time_average": "O(n²)",
        "time_worst": "O(n²)",
        "space": "O(1)",
        "stable": True,
        "description": "Builds the sorted array one element at a time by inserting into the correct position.",
    },
    # Aliases used by routes
    "merge": None,
    "quick": None,
    "insertion": None,
}
COMPLEXITY_INFO["merge"] = COMPLEXITY_INFO["merge_sort"]
COMPLEXITY_INFO["quick"] = COMPLEXITY_INFO["quick_sort"]
COMPLEXITY_INFO["insertion"] = COMPLEXITY_INFO["insertion_sort"]


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _id_tie_key(parcel: Dict):
    raw_id = parcel.get("id", "")
    try:
        return (0, int(raw_id), str(raw_id))
    except (TypeError, ValueError):
        return (1, 0, str(raw_id))


def get_sort_key(parcel: Dict, sort_by: str):
    """Extract primary sort key from parcel dict."""
    if sort_by == "priority":
        return parcel.get("priority") or 0
    elif sort_by == "deadline":
        return str(parcel.get("deadline") or "")
    elif sort_by == "weight":
        return float(parcel.get("weight") or 0.0)
    elif sort_by == "value":
        return float(parcel.get("value") or 0.0)
    else:
        return parcel.get(sort_by) or 0


def _cmp(a: Dict, b: Dict, sort_by: str, order: str) -> int:
    """Compare two parcels by primary key (respecting order), with deterministic ascending ID tie-break."""
    ka = get_sort_key(a, sort_by)
    kb = get_sort_key(b, sort_by)
    if ka < kb:
        return 1 if order == "desc" else -1
    if ka > kb:
        return -1 if order == "desc" else 1
    ta = _id_tie_key(a)
    tb = _id_tie_key(b)
    if ta < tb:
        return -1
    if ta > tb:
        return 1
    return 0


# ---------------------------------------------------------------------------
# Merge Sort
# ---------------------------------------------------------------------------

def merge_sort(
    parcels: List[Dict],
    sort_by: str = "priority",
    order: str = "desc",
) -> Tuple[List[Dict], List[Dict], float]:
    """
    Manual merge sort implementation.
    Returns: (sorted_list, trace_steps, execution_time_ms)
    trace_steps: list of dicts showing intermediate merge states.
    Handles: empty list, single element, already sorted, reverse sorted, duplicates.
    """
    trace: List[Dict] = []
    counter = [0]

    def _merge(left: List[Dict], right: List[Dict]) -> List[Dict]:
        result = []
        i = j = 0
        while i < len(left) and j < len(right):
            if _cmp(left[i], right[j], sort_by, order) <= 0:
                result.append(left[i])
                i += 1
            else:
                result.append(right[j])
                j += 1
        result.extend(left[i:])
        result.extend(right[j:])
        # Record merge trace only for non-trivial merges
        if len(left) + len(right) > 2:
            counter[0] += 1
            trace.append({
                "step": counter[0],
                "action": "merge",
                "left_ids": [p.get("id") for p in left],
                "right_ids": [p.get("id") for p in right],
                "merged_ids": [p.get("id") for p in result],
                "left_size": len(left),
                "right_size": len(right),
            })
        return result

    def _sort(arr: List[Dict]) -> List[Dict]:
        if len(arr) <= 1:
            return arr[:]
        mid = len(arr) // 2
        left = _sort(arr[:mid])
        right = _sort(arr[mid:])
        return _merge(left, right)

    if not parcels:
        return [], [], 0.0

    start = time.perf_counter()
    sorted_list = _sort(parcels)
    elapsed = (time.perf_counter() - start) * 1000

    return sorted_list, trace, round(elapsed, 4)


# ---------------------------------------------------------------------------
# Quick Sort
# ---------------------------------------------------------------------------

def quick_sort(
    parcels: List[Dict],
    sort_by: str = "priority",
    order: str = "desc",
) -> Tuple[List[Dict], List[Dict], float]:
    """Manual quicksort with median-of-three pivot. Returns (sorted, trace, time_ms)."""
    trace: List[Dict] = []
    counter = [0]

    def _pivot_index(arr: List[Dict], lo: int, hi: int) -> int:
        """Median-of-three: compare lo, mid, hi and pick median as pivot."""
        mid = (lo + hi) // 2
        # Sort lo, mid, hi into order
        if _cmp(arr[lo], arr[mid], sort_by, order) > 0:
            arr[lo], arr[mid] = arr[mid], arr[lo]
        if _cmp(arr[lo], arr[hi], sort_by, order) > 0:
            arr[lo], arr[hi] = arr[hi], arr[lo]
        if _cmp(arr[mid], arr[hi], sort_by, order) > 0:
            arr[mid], arr[hi] = arr[hi], arr[mid]
        # median is at mid; move to hi-1 for partition
        if hi - lo >= 2:
            arr[mid], arr[hi - 1] = arr[hi - 1], arr[mid]
            return hi - 1
        return mid

    def _partition(arr: List[Dict], lo: int, hi: int) -> int:
        pivot_idx = _pivot_index(arr, lo, hi)
        pivot = arr[pivot_idx]
        # Move pivot to end
        arr[pivot_idx], arr[hi] = arr[hi], arr[pivot_idx]
        store = lo
        for k in range(lo, hi):
            if _cmp(arr[k], pivot, sort_by, order) <= 0:
                arr[store], arr[k] = arr[k], arr[store]
                store += 1
        arr[store], arr[hi] = arr[hi], arr[store]
        return store

    def _qsort(arr: List[Dict], lo: int, hi: int):
        if lo < hi:
            pi = _partition(arr, lo, hi)
            counter[0] += 1
            trace.append({
                "step": counter[0],
                "action": "partition",
                "pivot_id": arr[pi].get("id"),
                "pivot_key": get_sort_key(arr[pi], sort_by),
                "lo": lo,
                "hi": hi,
                "pivot_pos": pi,
            })
            _qsort(arr, lo, pi - 1)
            _qsort(arr, pi + 1, hi)

    if not parcels:
        return [], [], 0.0

    arr = [p.copy() for p in parcels]
    start = time.perf_counter()
    _qsort(arr, 0, len(arr) - 1)
    elapsed = (time.perf_counter() - start) * 1000

    return arr, trace, round(elapsed, 4)


# ---------------------------------------------------------------------------
# Insertion Sort
# ---------------------------------------------------------------------------

def insertion_sort(
    parcels: List[Dict],
    sort_by: str = "priority",
    order: str = "desc",
) -> Tuple[List[Dict], List[Dict], float]:
    """Manual insertion sort. Returns (sorted, trace, time_ms)."""
    if not parcels:
        return [], [], 0.0

    trace: List[Dict] = []
    arr = [p.copy() for p in parcels]
    start = time.perf_counter()

    for i in range(1, len(arr)):
        key = arr[i]
        j = i - 1
        while j >= 0 and _cmp(arr[j], key, sort_by, order) > 0:
            arr[j + 1] = arr[j]
            j -= 1
        arr[j + 1] = key
        trace.append({
            "step": i,
            "action": "insert",
            "inserted_id": key.get("id"),
            "inserted_key": get_sort_key(key, sort_by),
            "final_position": j + 1,
            "sorted_prefix_ids": [arr[k].get("id") for k in range(i + 1)],
        })

    elapsed = (time.perf_counter() - start) * 1000
    return arr, trace, round(elapsed, 4)


# ---------------------------------------------------------------------------
# Compare all algorithms
# ---------------------------------------------------------------------------

def compare_algorithms(parcels: List[Dict], sort_by: str = "priority") -> Dict:
    """Run all three algorithms on the same data, return timing comparison."""
    results = {}
    for name, fn in [
        ("merge_sort", merge_sort),
        ("quick_sort", quick_sort),
        ("insertion_sort", insertion_sort),
    ]:
        sorted_list, trace, elapsed = fn(list(parcels), sort_by=sort_by, order="desc")
        results[name] = {
            "execution_time_ms": elapsed,
            "n_items": len(parcels),
            "n_trace_steps": len(trace),
            "complexity": COMPLEXITY_INFO[name],
        }
    return results


# ---------------------------------------------------------------------------
# Dispatcher helpers (backward-compatible with routes)
# ---------------------------------------------------------------------------

def run_sort(algorithm: str, parcels: List[Dict], sort_by: str, order: str) -> Dict:
    """Dispatch to the requested sorting algorithm. Returns structured result dict."""
    fn_map = {"merge": merge_sort, "quick": quick_sort, "insertion": insertion_sort,
              "merge_sort": merge_sort, "quick_sort": quick_sort, "insertion_sort": insertion_sort}
    fn = fn_map.get(algorithm)
    if fn is None:
        raise ValueError(f"Unknown algorithm: {algorithm}. Choose from merge, quick, insertion.")
    sorted_parcels, steps, elapsed_ms = fn(list(parcels), sort_by, order)
    algo_key = algorithm.replace("_sort", "")
    return {
        "sorted_parcels": sorted_parcels,
        "execution_time_ms": elapsed_ms,
        "steps": steps,
        "complexity": COMPLEXITY_INFO.get(algorithm, COMPLEXITY_INFO.get(algo_key)),
    }


def run_merge_sort(parcels: List[Dict], sort_by: str, order: str) -> Dict:
    return run_sort("merge", parcels, sort_by, order)


def run_quick_sort(parcels: List[Dict], sort_by: str, order: str) -> Dict:
    return run_sort("quick", parcels, sort_by, order)


def run_insertion_sort(parcels: List[Dict], sort_by: str, order: str) -> Dict:
    return run_sort("insertion", parcels, sort_by, order)
