"""
test_sorting.py – tests for merge_sort, quick_sort, insertion_sort, compare_algorithms.
"""
import pytest
import random
from app.algorithms.sorting import merge_sort, quick_sort, insertion_sort, compare_algorithms


# ─── helpers ────────────────────────────────────────────────────────────────

def make_parcel(name: str, weight: float, priority: int, deadline: str, value: float) -> dict:
    return {"id": name, "name": name, "weight": weight, "priority": priority,
            "deadline": deadline, "value": value}


SIMPLE_PARCELS = [
    make_parcel("C", 5.0, 1, "2024-12-30", 30.0),
    make_parcel("A", 2.0, 5, "2024-12-25", 100.0),
    make_parcel("B", 3.0, 3, "2024-12-28", 60.0),
]

ALGORITHMS = [merge_sort, quick_sort, insertion_sort]


# ─── Merge Sort ─────────────────────────────────────────────────────────────

class TestMergeSort:
    def test_empty_list(self):
        result, trace, ms = merge_sort([])
        assert result == []
        assert trace == []
        assert ms == 0.0

    def test_single_element(self):
        p = [make_parcel("X", 1.0, 3, "2024-12-25", 50.0)]
        result, trace, ms = merge_sort(p)
        assert len(result) == 1
        assert result[0]["id"] == "X"

    def test_already_sorted(self):
        parcels = [
            make_parcel("A", 2.0, 5, "2024-12-25", 100.0),
            make_parcel("B", 3.0, 3, "2024-12-28", 60.0),
            make_parcel("C", 5.0, 1, "2024-12-30", 30.0),
        ]
        result, _, _ = merge_sort(parcels, sort_by="priority", order="desc")
        priorities = [r["priority"] for r in result]
        assert priorities == sorted(priorities, reverse=True)

    def test_reverse_sorted(self):
        parcels = [
            make_parcel("A", 2.0, 1, "2024-12-30", 10.0),
            make_parcel("B", 3.0, 3, "2024-12-28", 60.0),
            make_parcel("C", 5.0, 5, "2024-12-25", 100.0),
        ]
        result, _, _ = merge_sort(parcels, sort_by="priority", order="desc")
        priorities = [r["priority"] for r in result]
        assert priorities == sorted(priorities, reverse=True)

    def test_duplicates(self):
        parcels = [
            make_parcel("A", 2.0, 3, "2024-12-25", 50.0),
            make_parcel("B", 3.0, 3, "2024-12-25", 50.0),
            make_parcel("C", 1.0, 3, "2024-12-25", 50.0),
        ]
        result, _, _ = merge_sort(parcels, sort_by="priority", order="desc")
        assert all(r["priority"] == 3 for r in result)
        assert len(result) == 3

    def test_sort_by_priority_desc(self):
        result, _, _ = merge_sort(SIMPLE_PARCELS, sort_by="priority", order="desc")
        priorities = [r["priority"] for r in result]
        assert priorities == sorted(priorities, reverse=True)

    def test_sort_by_weight_asc(self):
        result, _, _ = merge_sort(SIMPLE_PARCELS, sort_by="weight", order="asc")
        weights = [r["weight"] for r in result]
        assert weights == sorted(weights)

    def test_sort_by_deadline(self):
        result, _, _ = merge_sort(SIMPLE_PARCELS, sort_by="deadline", order="asc")
        deadlines = [r["deadline"] for r in result]
        assert deadlines == sorted(deadlines)

    def test_sort_by_value(self):
        result, _, _ = merge_sort(SIMPLE_PARCELS, sort_by="value", order="desc")
        values = [r["value"] for r in result]
        assert values == sorted(values, reverse=True)

    def test_large_dataset(self):
        random.seed(42)
        large = [make_parcel(str(i), random.uniform(0.5, 15.0), random.randint(1, 5),
                             "2024-12-25", random.uniform(20, 500)) for i in range(500)]
        result, _, ms = merge_sort(large, sort_by="priority", order="desc")
        assert len(result) == 500
        priorities = [r["priority"] for r in result]
        assert priorities == sorted(priorities, reverse=True)
        assert ms >= 0

    def test_returns_tuple_of_three(self):
        out = merge_sort(SIMPLE_PARCELS)
        assert isinstance(out, tuple) and len(out) == 3

    def test_original_not_mutated(self):
        import copy
        original = copy.deepcopy(SIMPLE_PARCELS)
        merge_sort(SIMPLE_PARCELS, sort_by="priority", order="desc")
        assert SIMPLE_PARCELS == original


# ─── Quick Sort ─────────────────────────────────────────────────────────────

class TestQuickSort:
    def test_empty_list(self):
        result, trace, ms = quick_sort([])
        assert result == []
        assert ms == 0.0

    def test_single_element(self):
        p = [make_parcel("X", 1.0, 3, "2024-12-25", 50.0)]
        result, _, _ = quick_sort(p)
        assert len(result) == 1
        assert result[0]["id"] == "X"

    def test_already_sorted(self):
        parcels = [
            make_parcel("A", 2.0, 5, "2024-12-25", 100.0),
            make_parcel("B", 3.0, 3, "2024-12-28", 60.0),
            make_parcel("C", 5.0, 1, "2024-12-30", 30.0),
        ]
        result, _, _ = quick_sort(parcels, sort_by="priority", order="desc")
        priorities = [r["priority"] for r in result]
        assert priorities == sorted(priorities, reverse=True)

    def test_reverse_sorted(self):
        parcels = [
            make_parcel("A", 2.0, 1, "2024-12-30", 10.0),
            make_parcel("B", 3.0, 3, "2024-12-28", 60.0),
            make_parcel("C", 5.0, 5, "2024-12-25", 100.0),
        ]
        result, _, _ = quick_sort(parcels, sort_by="priority", order="desc")
        priorities = [r["priority"] for r in result]
        assert priorities == sorted(priorities, reverse=True)

    def test_duplicates(self):
        parcels = [
            make_parcel("A", 2.0, 3, "2024-12-25", 50.0),
            make_parcel("B", 3.0, 3, "2024-12-25", 50.0),
            make_parcel("C", 1.0, 3, "2024-12-25", 50.0),
        ]
        result, _, _ = quick_sort(parcels, sort_by="priority", order="desc")
        assert len(result) == 3

    def test_sort_by_priority_desc(self):
        result, _, _ = quick_sort(SIMPLE_PARCELS, sort_by="priority", order="desc")
        priorities = [r["priority"] for r in result]
        assert priorities == sorted(priorities, reverse=True)

    def test_sort_by_weight_asc(self):
        result, _, _ = quick_sort(SIMPLE_PARCELS, sort_by="weight", order="asc")
        weights = [r["weight"] for r in result]
        assert weights == sorted(weights)

    def test_sort_by_deadline(self):
        result, _, _ = quick_sort(SIMPLE_PARCELS, sort_by="deadline", order="asc")
        deadlines = [r["deadline"] for r in result]
        assert deadlines == sorted(deadlines)

    def test_sort_by_value(self):
        result, _, _ = quick_sort(SIMPLE_PARCELS, sort_by="value", order="desc")
        values = [r["value"] for r in result]
        assert values == sorted(values, reverse=True)

    def test_large_dataset(self):
        random.seed(42)
        large = [make_parcel(str(i), random.uniform(0.5, 15.0), random.randint(1, 5),
                             "2024-12-25", random.uniform(20, 500)) for i in range(500)]
        result, _, ms = quick_sort(large, sort_by="priority", order="desc")
        assert len(result) == 500
        priorities = [r["priority"] for r in result]
        assert priorities == sorted(priorities, reverse=True)

    def test_returns_tuple_of_three(self):
        out = quick_sort(SIMPLE_PARCELS)
        assert isinstance(out, tuple) and len(out) == 3


# ─── Insertion Sort ──────────────────────────────────────────────────────────

class TestInsertionSort:
    def test_empty_list(self):
        result, trace, ms = insertion_sort([])
        assert result == []
        assert ms == 0.0

    def test_single_element(self):
        p = [make_parcel("X", 1.0, 3, "2024-12-25", 50.0)]
        result, _, _ = insertion_sort(p)
        assert len(result) == 1
        assert result[0]["id"] == "X"

    def test_already_sorted(self):
        parcels = [
            make_parcel("A", 2.0, 5, "2024-12-25", 100.0),
            make_parcel("B", 3.0, 3, "2024-12-28", 60.0),
            make_parcel("C", 5.0, 1, "2024-12-30", 30.0),
        ]
        result, _, _ = insertion_sort(parcels, sort_by="priority", order="desc")
        priorities = [r["priority"] for r in result]
        assert priorities == sorted(priorities, reverse=True)

    def test_reverse_sorted(self):
        parcels = [
            make_parcel("A", 2.0, 1, "2024-12-30", 10.0),
            make_parcel("B", 3.0, 3, "2024-12-28", 60.0),
            make_parcel("C", 5.0, 5, "2024-12-25", 100.0),
        ]
        result, _, _ = insertion_sort(parcels, sort_by="priority", order="desc")
        priorities = [r["priority"] for r in result]
        assert priorities == sorted(priorities, reverse=True)

    def test_duplicates(self):
        parcels = [
            make_parcel("A", 2.0, 3, "2024-12-25", 50.0),
            make_parcel("B", 3.0, 3, "2024-12-25", 50.0),
            make_parcel("C", 1.0, 3, "2024-12-25", 50.0),
        ]
        result, _, _ = insertion_sort(parcels, sort_by="priority", order="desc")
        assert len(result) == 3

    def test_sort_by_priority_desc(self):
        result, _, _ = insertion_sort(SIMPLE_PARCELS, sort_by="priority", order="desc")
        priorities = [r["priority"] for r in result]
        assert priorities == sorted(priorities, reverse=True)

    def test_sort_by_weight_asc(self):
        result, _, _ = insertion_sort(SIMPLE_PARCELS, sort_by="weight", order="asc")
        weights = [r["weight"] for r in result]
        assert weights == sorted(weights)

    def test_sort_by_deadline(self):
        result, _, _ = insertion_sort(SIMPLE_PARCELS, sort_by="deadline", order="asc")
        deadlines = [r["deadline"] for r in result]
        assert deadlines == sorted(deadlines)

    def test_sort_by_value(self):
        result, _, _ = insertion_sort(SIMPLE_PARCELS, sort_by="value", order="desc")
        values = [r["value"] for r in result]
        assert values == sorted(values, reverse=True)

    def test_large_dataset(self):
        random.seed(42)
        large = [make_parcel(str(i), random.uniform(0.5, 15.0), random.randint(1, 5),
                             "2024-12-25", random.uniform(20, 500)) for i in range(500)]
        result, _, ms = insertion_sort(large, sort_by="priority", order="desc")
        assert len(result) == 500
        priorities = [r["priority"] for r in result]
        assert priorities == sorted(priorities, reverse=True)

    def test_trace_has_steps(self):
        result, trace, _ = insertion_sort(SIMPLE_PARCELS)
        # Insertion sort emits 1 step per element (after the first)
        assert len(trace) == len(SIMPLE_PARCELS) - 1


# ─── Sorting Comparison ──────────────────────────────────────────────────────

class TestSortingComparison:
    def test_all_produce_same_result(self):
        """All three algorithms must produce identically ordered output."""
        parcels = [
            make_parcel("D", 4.0, 2, "2024-12-27", 80.0),
            make_parcel("A", 2.0, 5, "2024-12-25", 100.0),
            make_parcel("B", 3.0, 3, "2024-12-28", 60.0),
            make_parcel("C", 5.0, 1, "2024-12-30", 30.0),
        ]
        for sort_by in ("priority", "weight", "value", "deadline"):
            r_merge, _, _ = merge_sort(parcels, sort_by=sort_by, order="desc")
            r_quick, _, _ = quick_sort(parcels, sort_by=sort_by, order="desc")
            r_insert, _, _ = insertion_sort(parcels, sort_by=sort_by, order="desc")
            ids_m = [p["id"] for p in r_merge]
            ids_q = [p["id"] for p in r_quick]
            ids_i = [p["id"] for p in r_insert]
            assert ids_m == ids_q == ids_i, (
                f"Mismatch on sort_by={sort_by}: merge={ids_m}, quick={ids_q}, insert={ids_i}"
            )

    def test_compare_algorithms_returns_timing(self):
        result = compare_algorithms(SIMPLE_PARCELS, sort_by="priority")
        assert "merge_sort" in result
        assert "quick_sort" in result
        assert "insertion_sort" in result
        for algo, info in result.items():
            assert "execution_time_ms" in info
            assert info["execution_time_ms"] >= 0
            assert "n_items" in info
            assert "complexity" in info

    def test_compare_algorithms_empty(self):
        result = compare_algorithms([], sort_by="priority")
        for algo in ("merge_sort", "quick_sort", "insertion_sort"):
            assert algo in result

    def test_asc_vs_desc_are_reversed(self):
        result_desc, _, _ = merge_sort(SIMPLE_PARCELS, sort_by="priority", order="desc")
        result_asc, _, _ = merge_sort(SIMPLE_PARCELS, sort_by="priority", order="asc")
        ids_desc = [p["id"] for p in result_desc]
        ids_asc = [p["id"] for p in result_asc]
        assert ids_desc == list(reversed(ids_asc))
