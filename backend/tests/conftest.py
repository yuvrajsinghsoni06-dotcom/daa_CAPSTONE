"""
conftest.py – shared pytest fixtures for the Mini-Courier Planner test suite.
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.db.database import Base, get_db

# Use in-memory SQLite for tests (no file on disk, fully isolated)
SQLALCHEMY_TEST_DATABASE_URL = "sqlite://"


@pytest.fixture
def test_client():
    engine = create_engine(
        SQLALCHEMY_TEST_DATABASE_URL,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    client = TestClient(app)
    yield client
    Base.metadata.drop_all(bind=engine)
    app.dependency_overrides.clear()


@pytest.fixture
def sample_parcels():
    return [
        {
            "name": "Test Package A",
            "weight": 2.0,
            "priority": 5,
            "deadline": "2024-12-25",
            "destination": "Location A",
            "value": 100.0,
        },
        {
            "name": "Test Package B",
            "weight": 3.0,
            "priority": 3,
            "deadline": "2024-12-28",
            "destination": "Location B",
            "value": 60.0,
        },
        {
            "name": "Test Package C",
            "weight": 5.0,
            "priority": 1,
            "deadline": "2024-12-30",
            "destination": "Location C",
            "value": 30.0,
        },
    ]


@pytest.fixture
def sample_graph():
    """Minimal 4-node graph for algorithm tests."""
    return {
        "locations": [
            {"name": "Warehouse", "is_depot": True, "x_coord": 0, "y_coord": 0},
            {"name": "Downtown Hub", "is_depot": False, "x_coord": 5, "y_coord": 2},
            {"name": "City Hospital", "is_depot": False, "x_coord": 3, "y_coord": 7},
            {"name": "Mall Junction", "is_depot": False, "x_coord": 7, "y_coord": -2},
        ],
        "edges": [
            {"from_location": "Warehouse", "to_location": "Downtown Hub", "distance": 5.2, "is_directed": False},
            {"from_location": "Warehouse", "to_location": "City Hospital", "distance": 7.6, "is_directed": False},
            {"from_location": "Downtown Hub", "to_location": "Mall Junction", "distance": 4.1, "is_directed": False},
            {"from_location": "Downtown Hub", "to_location": "City Hospital", "distance": 7.2, "is_directed": False},
            {"from_location": "City Hospital", "to_location": "Mall Junction", "distance": 9.0, "is_directed": False},
        ],
    }
