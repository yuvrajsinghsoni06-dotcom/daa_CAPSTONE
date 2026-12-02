"""
test_integration.py – end-to-end integration tests for Courier Optimization workflow.
"""
import pytest


class TestIntegration:
    def _seed_data(self, client):
        locs = [
            {"name": "Warehouse", "is_depot": True, "x_coord": 0, "y_coord": 0},
            {"name": "Hub A", "is_depot": False, "x_coord": 2, "y_coord": 3},
            {"name": "Hub B", "is_depot": False, "x_coord": 5, "y_coord": 1},
            {"name": "Hub C", "is_depot": False, "x_coord": 8, "y_coord": 4},
        ]
        for l in locs:
            client.post("/api/locations", json=l)

        edges = [
            {"from_location": "Warehouse", "to_location": "Hub A", "distance": 3.0, "is_directed": False},
            {"from_location": "Hub A", "to_location": "Hub B", "distance": 4.0, "is_directed": False},
            {"from_location": "Hub B", "to_location": "Hub C", "distance": 5.0, "is_directed": False},
            {"from_location": "Warehouse", "to_location": "Hub B", "distance": 6.0, "is_directed": False},
        ]
        for e in edges:
            client.post("/api/edges", json=e)

        parcels = [
            {"name": "P1", "weight": 2.0, "priority": 5, "deadline": "2024-12-25", "destination": "Hub A", "value": 100.0},
            {"name": "P2", "weight": 3.0, "priority": 4, "deadline": "2024-12-26", "destination": "Hub B", "value": 150.0},
            {"name": "P3", "weight": 8.0, "priority": 2, "deadline": "2024-12-28", "destination": "Hub C", "value": 50.0},
        ]
        for p in parcels:
            client.post("/api/parcels", json=p)

    def test_full_courier_optimization(self, test_client):
        self._seed_data(test_client)
        res = test_client.post("/api/algorithms/optimize", json={
            "capacity": 5.0,
            "sort_algorithm": "merge",
            "sort_by": "priority",
            "depot": "Warehouse",
            "return_to_depot": True,
        })
        assert res.status_code == 200
        data = res.json()
        assert data["selected_count"] == 2
        assert data["summary"]["used_weight"] == pytest.approx(5.0)
        assert data["summary"]["total_value"] == pytest.approx(250.0)
        # Hub C was NOT selected, so it should NOT be in the route!
        assert "Hub C" not in data["route_result"]["route"]
        assert "Hub A" in data["route_result"]["route"]
        assert "Hub B" in data["route_result"]["route"]
        assert data["route_result"]["is_complete"] is True

    def test_no_feasible_selection(self, test_client):
        self._seed_data(test_client)
        res = test_client.post("/api/algorithms/optimize", json={
            "capacity": 1.0,
            "sort_algorithm": "quick",
            "sort_by": "priority",
            "depot": "Warehouse",
            "return_to_depot": True,
        })
        assert res.status_code == 200
        data = res.json()
        assert data["selected_count"] == 0
        assert data["route_result"]["route"] == ["Warehouse"]
        assert data["route_result"]["total_distance"] == 0.0

    def test_invalid_parcel_destination_reported_unreachable(self, test_client):
        self._seed_data(test_client)
        test_client.post("/api/parcels", json={
            "name": "Ghost Parcel",
            "weight": 1.0,
            "priority": 5,
            "deadline": "2024-12-24",
            "destination": "Unknown Island",
            "value": 999.0,
        })
        res = test_client.post("/api/algorithms/optimize", json={
            "capacity": 5.0,
            "sort_algorithm": "merge",
            "sort_by": "priority",
            "depot": "Warehouse",
            "return_to_depot": True,
        })
        assert res.status_code == 200
        data = res.json()
        assert data["route_result"]["is_complete"] is False
        assert "Unknown Island" in data["route_result"]["unreachable"]
