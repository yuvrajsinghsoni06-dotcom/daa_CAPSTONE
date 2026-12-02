"""
test_tsp.py – tests for Nearest Neighbor TSP approximation algorithm.
"""
import pytest
from app.algorithms.dijkstra import build_adjacency_list, shortest_path_between_all
from app.algorithms.tsp import nearest_neighbor_tsp


def make_matrix(nodes, edges):
    locs = [{"name": n} for n in nodes]
    edge_dicts = [{"from_location": u, "to_location": v, "distance": d, "is_directed": False} for u, v, d in edges]
    adj = build_adjacency_list(locs, edge_dicts)
    return shortest_path_between_all(nodes, adj)


class TestTSP:
    def test_single_destination(self):
        matrix = make_matrix(["Depot", "A"], [("Depot", "A", 5.0)])
        res = nearest_neighbor_tsp("Depot", ["A"], matrix, return_to_depot=True)
        assert res["route"] == ["Depot", "A", "Depot"]
        assert res["total_distance"] == pytest.approx(10.0)
        assert res["is_complete"] is True

    def test_multiple_destinations(self):
        matrix = make_matrix(
            ["Depot", "A", "B", "C"],
            [("Depot", "A", 2), ("Depot", "B", 5), ("Depot", "C", 9),
             ("A", "B", 3), ("B", "C", 4), ("A", "C", 8)],
        )
        res = nearest_neighbor_tsp("Depot", ["A", "B", "C"], matrix, return_to_depot=True)
        assert res["route"][0] == "Depot"
        assert res["route"][-1] == "Depot"
        assert set(["A", "B", "C"]).issubset(set(res["route"]))
        assert res["is_complete"] is True
        assert len(res["legs"]) == 4

    def test_no_return_to_depot(self):
        matrix = make_matrix(["Depot", "A", "B"], [("Depot", "A", 2), ("A", "B", 3), ("Depot", "B", 6)])
        res = nearest_neighbor_tsp("Depot", ["A", "B"], matrix, return_to_depot=False)
        assert res["route"] == ["Depot", "A", "B"]
        assert res["total_distance"] == pytest.approx(5.0)
        assert res["is_complete"] is True

    def test_unreachable_destination(self):
        matrix = make_matrix(["Depot", "A", "Island"], [("Depot", "A", 3)])
        res = nearest_neighbor_tsp("Depot", ["A", "Island"], matrix, return_to_depot=True)
        assert res["is_complete"] is False
        assert "Island" in res["unreachable"]

    def test_deterministic_tie_breaking(self):
        matrix = make_matrix(
            ["Depot", "Zeta", "Alpha"],
            [("Depot", "Zeta", 4), ("Depot", "Alpha", 4), ("Zeta", "Alpha", 5)],
        )
        res = nearest_neighbor_tsp("Depot", ["Zeta", "Alpha"], matrix, return_to_depot=False)
        # Alphabetical tie-breaking: Alpha before Zeta
        assert res["route"] == ["Depot", "Alpha", "Zeta"]
