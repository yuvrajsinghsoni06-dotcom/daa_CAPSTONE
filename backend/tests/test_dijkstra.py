"""
test_dijkstra.py – tests for Dijkstra's shortest path algorithm.
"""
import pytest
from app.algorithms.dijkstra import build_adjacency_list, dijkstra, run_dijkstra, shortest_path_between_all


def make_graph(nodes, edges):
    locs = [{"name": n} for n in nodes]
    edge_dicts = [
        {"from_location": u, "to_location": v, "distance": d, "is_directed": directed}
        for (u, v, d, *rest) in edges
        for directed in ([rest[0]] if rest else [False])
    ]
    return locs, edge_dicts


class TestDijkstra:
    def test_single_node(self):
        locs, edges = make_graph(["A"], [])
        res = run_dijkstra("A", locs, edges, "A")
        assert res["distances"]["A"] == 0.0
        assert res["path"] == ["A"]
        assert res["path_distance"] == 0.0
        assert res["unreachable"] == []

    def test_direct_path(self):
        locs, edges = make_graph(["A", "B"], [("A", "B", 5.5)])
        res = run_dijkstra("A", locs, edges, "B")
        assert res["path"] == ["A", "B"]
        assert res["path_distance"] == pytest.approx(5.5)

    def test_multiple_paths_finds_shortest(self):
        locs, edges = make_graph(
            ["A", "B", "C", "D"],
            [("A", "B", 2), ("B", "D", 3), ("A", "C", 1), ("C", "D", 10), ("A", "D", 8)],
        )
        res = run_dijkstra("A", locs, edges, "D")
        assert res["path"] == ["A", "B", "D"]
        assert res["path_distance"] == pytest.approx(5.0)

    def test_disconnected_graph(self):
        locs, edges = make_graph(["A", "B", "C", "D"], [("A", "B", 3), ("C", "D", 4)])
        res = run_dijkstra("A", locs, edges, "D")
        assert res["path"] is None
        assert res["path_distance"] is None
        assert set(res["unreachable"]) == {"C", "D"}

    def test_equal_distance_paths(self):
        locs, edges = make_graph(
            ["A", "B", "C", "D"],
            [("A", "B", 2), ("B", "D", 2), ("A", "C", 2), ("C", "D", 2)],
        )
        res = run_dijkstra("A", locs, edges, "D")
        assert res["path_distance"] == pytest.approx(4.0)
        assert res["path"][0] == "A" and res["path"][-1] == "D"

    def test_invalid_source(self):
        locs, edges = make_graph(["A", "B"], [("A", "B", 1)])
        with pytest.raises(ValueError):
            run_dijkstra("Z", locs, edges)

    def test_unreachable_target(self):
        locs, edges = make_graph(["A", "B", "Isolated"], [("A", "B", 5)])
        res = run_dijkstra("A", locs, edges, "Isolated")
        assert res["path"] is None
        assert "Isolated" in res["unreachable"]

    def test_negative_weight_rejection(self):
        locs, edges = make_graph(["A", "B"], [("A", "B", -3.0)])
        with pytest.raises(ValueError, match="Negative"):
            run_dijkstra("A", locs, edges)

    def test_directed_graph(self):
        locs, edges = make_graph(["A", "B"], [("A", "B", 4.0, True)])
        res_forward = run_dijkstra("A", locs, edges, "B")
        res_backward = run_dijkstra("B", locs, edges, "A")
        assert res_forward["path_distance"] == pytest.approx(4.0)
        assert res_backward["path"] is None

    def test_shortest_path_between_all(self):
        locs, edges = make_graph(["A", "B", "C"], [("A", "B", 2), ("B", "C", 3), ("A", "C", 10)])
        adj = build_adjacency_list(locs, edges)
        matrix = shortest_path_between_all(["A", "B", "C"], adj)
        assert matrix["A"]["C"] == pytest.approx(5.0)
        assert matrix["C"]["A"] == pytest.approx(5.0)
