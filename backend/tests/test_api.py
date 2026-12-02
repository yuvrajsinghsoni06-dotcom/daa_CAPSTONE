"""
test_api.py – tests for FastAPI REST endpoints (Parcels, Locations, Edges, Algorithms, Benchmark).
"""
import io
import json


class TestParcelAPI:
    def test_create_and_get_parcel(self, test_client):
        payload = {
            "name": "Laptop",
            "weight": 2.5,
            "priority": 5,
            "deadline": "2024-12-25",
            "destination": "Tech District",
            "value": 500.0,
            "category": "Electronics",
        }
        res = test_client.post("/api/parcels", json=payload)
        assert res.status_code == 201
        created = res.json()
        assert created["name"] == "Laptop"
        pid = created["id"]

        res_list = test_client.get("/api/parcels")
        assert res_list.status_code == 200
        assert len(res_list.json()) == 1

        res_one = test_client.get(f"/api/parcels/{pid}")
        assert res_one.status_code == 200
        assert res_one.json()["id"] == pid

    def test_update_and_delete_parcel(self, test_client):
        res = test_client.post("/api/parcels", json={
            "name": "Box", "weight": 1.0, "priority": 2,
            "deadline": "2024-12-30", "destination": "Hub", "value": 20.0,
        })
        pid = res.json()["id"]

        upd = test_client.put(f"/api/parcels/{pid}", json={"priority": 5, "value": 99.0})
        assert upd.status_code == 200
        assert upd.json()["priority"] == 5
        assert upd.json()["value"] == 99.0

        dele = test_client.delete(f"/api/parcels/{pid}")
        assert dele.status_code == 200
        assert test_client.get(f"/api/parcels/{pid}").status_code == 404

    def test_invalid_parcel_data(self, test_client):
        res = test_client.post("/api/parcels", json={
            "name": "Bad", "weight": -1.0, "priority": 10,
            "deadline": "not-a-date", "destination": "Hub", "value": 10.0,
        })
        assert res.status_code == 422

    def test_json_import_export(self, test_client):
        items = [
            {"name": "J1", "weight": 1.5, "priority": 3, "deadline": "2024-12-25", "destination": "Hub", "value": 30.0},
            {"name": "J2", "weight": 2.5, "priority": 4, "deadline": "2024-12-26", "destination": "Hub", "value": 50.0},
        ]
        file_bytes = io.BytesIO(json.dumps(items).encode("utf-8"))
        res = test_client.post("/api/parcels/import/json", files={"file": ("parcels.json", file_bytes, "application/json")})
        assert res.status_code == 200
        assert res.json()["created"] == 2

        exp = test_client.get("/api/parcels/export/json")
        assert exp.status_code == 200


class TestLocationAndBenchmarkAPI:
    def test_location_and_edge_crud(self, test_client):
        l1 = test_client.post("/api/locations", json={"name": "Warehouse", "is_depot": True, "x_coord": 0, "y_coord": 0})
        l2 = test_client.post("/api/locations", json={"name": "Downtown", "is_depot": False, "x_coord": 10, "y_coord": 10})
        assert l1.status_code == 201
        assert l2.status_code == 201

        e1 = test_client.post("/api/edges", json={"from_location": "Warehouse", "to_location": "Downtown", "distance": 5.2, "is_directed": False})
        assert e1.status_code == 201

        graph = test_client.get("/api/graph")
        assert graph.status_code == 200
        assert len(graph.json()["locations"]) == 2
        assert len(graph.json()["edges"]) == 1

    def test_benchmark_endpoint(self, test_client):
        res = test_client.post("/api/benchmark/run", json={
            "algorithms": ["merge_sort", "quick_sort"],
            "sizes": [10, 50],
            "repetitions": 2,
        })
        assert res.status_code == 200
        data = res.json()
        assert data["total_runs"] == 4
        assert len(data["results"]) == 4
