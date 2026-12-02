"""
test_knapsack.py – tests for knapsack_01 dynamic programming algorithm.
"""
import pytest
from app.algorithms.knapsack import knapsack_01


def make_item(name: str, weight: float, value: float, priority: int = 3,
              deadline: str = "2024-12-25", destination: str = "Hub") -> dict:
    return {"id": name, "name": name, "weight": weight, "value": value,
            "priority": priority, "deadline": deadline, "destination": destination}


class TestKnapsack:
    # ── empty / zero / invalid edge cases ────────────────────────────────

    def test_empty_parcels(self):
        result = knapsack_01(10.0, [])
        assert result["selected_parcels"] == []
        assert result["total_value"] == 0.0
        assert result["total_weight"] == 0.0
        assert result["optimal_value"] == 0.0

    def test_zero_capacity(self):
        items = [make_item("A", 2.0, 50.0)]
        result = knapsack_01(0, items)
        assert result["selected_parcels"] == []
        assert result["total_value"] == 0.0

    def test_negative_capacity(self):
        items = [make_item("A", 2.0, 50.0)]
        with pytest.raises(ValueError):
            knapsack_01(-5.0, items)

    def test_invalid_weight_raises(self):
        items = [make_item("Bad", -2.0, 50.0)]
        with pytest.raises(ValueError):
            knapsack_01(10.0, items)

    # ── basic correctness ────────────────────────────────────────────────

    def test_all_weights_exceed_capacity(self):
        items = [
            make_item("A", 50.0, 500.0),
            make_item("B", 60.0, 400.0),
        ]
        result = knapsack_01(10.0, items)
        assert result["selected_parcels"] == []
        assert result["total_value"] == 0.0
        assert result["total_weight"] == 0.0

    def test_basic_selection(self):
        """Classic 3-item knapsack with known optimal answer."""
        items = [
            make_item("I1", 2.0, 6.0),
            make_item("I2", 2.0, 10.0),
            make_item("I3", 3.0, 12.0),
        ]
        result = knapsack_01(5.0, items)
        assert result["optimal_value"] == pytest.approx(22.0)
        selected_names = {p["name"] for p in result["selected_parcels"]}
        assert "I2" in selected_names
        assert "I3" in selected_names

    def test_exact_capacity_fit(self):
        """Items that exactly fill capacity."""
        items = [
            make_item("A", 3.0, 30.0),
            make_item("B", 4.0, 40.0),
            make_item("C", 3.0, 50.0),
        ]
        result = knapsack_01(7.0, items)
        assert result["total_weight"] <= 7.0
        assert result["optimal_value"] == pytest.approx(90.0)

    def test_optimal_selection_known(self):
        """Verify DP gives the classically known optimal value."""
        items = [
            make_item("I1", 1.0, 1.0),
            make_item("I2", 3.0, 4.0),
            make_item("I3", 4.0, 5.0),
            make_item("I4", 5.0, 7.0),
        ]
        result = knapsack_01(7.0, items)
        assert result["optimal_value"] == pytest.approx(9.0)

    def test_multiple_optimal_solutions(self):
        """When multiple solutions have same value, any is acceptable."""
        items = [
            make_item("A", 2.0, 100.0),
            make_item("B", 2.0, 100.0),
            make_item("C", 2.0, 100.0),
        ]
        result = knapsack_01(4.0, items)
        assert result["optimal_value"] == pytest.approx(200.0)
        assert len(result["selected_parcels"]) == 2

    def test_single_item_fits(self):
        result = knapsack_01(10.0, [make_item("Solo", 5.0, 100.0)])
        assert len(result["selected_parcels"]) == 1
        assert result["total_value"] == pytest.approx(100.0)
        assert result["total_weight"] == pytest.approx(5.0)

    def test_single_item_does_not_fit(self):
        result = knapsack_01(10.0, [make_item("Heavy", 15.0, 100.0)])
        assert result["selected_parcels"] == []
        assert result["total_value"] == pytest.approx(0.0)

    def test_fractional_weights(self):
        items = [
            make_item("A", 1.5, 50.0),
            make_item("B", 2.5, 80.0),
            make_item("C", 3.0, 90.0),
        ]
        result = knapsack_01(4.0, items)
        assert result["total_weight"] <= 4.0 + 1e-9
        assert result["optimal_value"] == pytest.approx(130.0)

    def test_dp_table_dimensions(self):
        items = [
            make_item("A", 1.0, 10.0),
            make_item("B", 2.0, 20.0),
            make_item("C", 3.0, 30.0),
        ]
        result = knapsack_01(0.5, items)
        dp = result["dp_table"]
        assert len(dp) == 4  # n+1
        assert len(dp[0]) == len(result["dp_col_weights"])
        assert result["dp_col_weights"][-1] == pytest.approx(0.5)

    def test_selected_plus_rejected_equals_total(self):
        items = [make_item(f"P{i}", float(i + 1), float((i + 1) * 10)) for i in range(5)]
        result = knapsack_01(8.0, items)
        total = len(result["selected_parcels"]) + len(result["rejected_parcels"])
        assert total == len(items)

    def test_response_has_required_fields(self):
        result = knapsack_01(5.0, [make_item("A", 2.0, 50.0)])
        required = [
            "selected_parcels", "rejected_parcels", "total_value",
            "total_weight", "remaining_capacity", "efficiency_percent",
            "dp_table", "execution_time_ms", "optimal_value", "steps",
        ]
        for field in required:
            assert field in result, f"Missing field: {field}"

    def test_efficiency_percent(self):
        items = [make_item("A", 5.0, 100.0)]
        result = knapsack_01(10.0, items)
        assert result["efficiency_percent"] == pytest.approx(50.0)

    def test_execution_time_ms_non_negative(self):
        items = [make_item(f"P{i}", float(i + 1), float(i * 20 + 10)) for i in range(10)]
        result = knapsack_01(20.0, items)
        assert result["execution_time_ms"] >= 0
