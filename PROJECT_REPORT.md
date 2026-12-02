# PROJECT REPORT
## Mini-Courier Planner: Intelligent Parcel Packing and Route Optimization System

**Course:** Design and Analysis of Algorithms (`ETCCDA302`)  
**Programme:** B.Tech CSE & Specializations  
**Institution:** K.R. Mangalam University, Gurugram, Haryana  
**Faculty:** Dr. Shweta Agarwal  

---

## 1. Introduction
Modern last-mile courier logistics faces two tightly coupled operational challenges: deciding **which parcels** to load onto a weight-constrained delivery vehicle to maximize priority and reward, and determining **the delivery route** across a road network to minimize total travel distance. **Mini-Courier Planner** is a full-stack web application in which manually implemented Python algorithms power a React + FastAPI + SQLite logistics platform.

## 2. Problem Statement
Given a set of customer parcels (each with weight, priority, delivery deadline, destination, and reward value), a vehicle weight capacity $W$, a starting warehouse/depot, and a weighted road network graph $G = (V, E)$:
1. Prioritize parcels deterministically according to user-selected criteria.
2. Select a subset of parcels maximizing total reward without exceeding vehicle capacity $W$.
3. Extract the unique delivery destinations of the **selected** parcels only.
4. Compute shortest-path road distances between delivery stops.
5. Generate an ordered delivery tour starting and optionally ending at the depot.

## 3. Objectives
- Implement **Merge Sort**, **Quick Sort**, **Insertion Sort**, **0/1 Knapsack Dynamic Programming**, **Dijkstra's Shortest Path**, and **Nearest Neighbor TSP** manually in Python without delegating core logic to external algorithm libraries.
- Connect the Python algorithms to a responsive React + Vite + Tailwind CSS web application via FastAPI REST APIs and SQLite persistence.
- Benchmark empirical algorithm runtimes across increasing dataset sizes using `time.perf_counter()` and visualize results using Recharts.
- Validate correctness, edge cases, and API integration with an automated `pytest` test suite.

## 4. Proposed System & Architecture

```mermaid
flowchart LR
    UI["React + Vite + Tailwind UI"] -->|Axios REST| API["FastAPI Backend"]
    API --> DB["SQLite (SQLAlchemy ORM)"]
    API --> S["Sorting (Merge / Quick / Insertion)"]
    API --> K["0/1 Knapsack DP"]
    API --> D["Dijkstra Shortest Path"]
    API --> T["Nearest Neighbor TSP"]
```

### Technology Stack
- **Backend:** Python 3.14, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.x, SQLite (`courier.db`)
- **Frontend:** React 18, Vite, Tailwind CSS, TanStack React Query, Recharts, Lucide Icons, `react-force-graph-2d`
- **Testing:** `pytest`, FastAPI `TestClient`, `httpx`

## 5. Requirements

### 5.1 Functional Requirements
- **FR1:** Parcel CRUD with validation (positive weight, priority 1–5, ISO deadline, non-negative value) and CSV/JSON import & export.
- **FR2:** Delivery location and weighted road edge CRUD (directed or undirected) with depot selection and interactive graph visualization.
- **FR3:** Manual execution and trace inspection for Merge Sort, Quick Sort, and Insertion Sort.
- **FR4:** 0/1 Knapsack DP optimization with DP table visualization, backtracking decisions, and packing efficiency metrics.
- **FR5:** Dijkstra's Shortest Path with predecessor reconstruction, unreachable node reporting, and negative-weight rejection.
- **FR6:** Nearest Neighbor TSP approximation over Dijkstra shortest-path distances.
- **FR7:** Integrated 7-step courier optimization workflow and live performance benchmarking.

### 5.2 Non-Functional Requirements
- Responsive layout across desktop, tablet, and mobile viewports.
- Reproducible seeded datasets for fair algorithm benchmarking, with dataset generation excluded from execution timing.
- Centralized input validation and error handling (HTTP 400 / 404 / 409 / 422).

## 6. Data Structures
- **Parcel Records:** Relational table `parcels` (`id`, `name`, `weight`, `priority`, `deadline`, `destination`, `value`, `category`, `created_at`).
- **Road Network Graph:** Adjacency list `Dict[str, List[Tuple[str, float]]]` constructed from `locations` and `edges` tables, supporting $O(V + E)$ space for sparse road networks.
- **Priority Queue:** Binary min-heap via Python's `heapq` in Dijkstra's algorithm.
- **DP Table:** 2D table `dp[n+1][W+1]` with adaptive integer scaling (`scale = 1, 10, 100`) to handle fractional weights accurately.

## 7. Algorithm Selection, Implementation & Complexity

| Algorithm | Best Time | Average Time | Worst Time | Space | Role in System |
|-----------|-----------|--------------|------------|-------|----------------|
| Merge Sort | $O(n \log n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ | Stable parcel prioritization |
| Quick Sort | $O(n \log n)$ | $O(n \log n)$ | $O(n^2)$ | $O(\log n)$ | Fast in-place sorting (median-of-three pivot) |
| Insertion Sort | $O(n)$ | $O(n^2)$ | $O(n^2)$ | $O(1)$ | Adaptive sorting for small/nearly sorted manifests |
| 0/1 Knapsack DP | $O(n \cdot W)$ | $O(n \cdot W)$ | $O(n \cdot W)$ | $O(n \cdot W)$ | Exact optimal parcel selection |
| Dijkstra (Min-Heap) | $O((V+E)\log V)$ | $O((V+E)\log V)$ | $O((V+E)\log V)$ | $O(V+E)$ | Shortest road paths between stops |
| Nearest Neighbor TSP | $O(k^2)$ | $O(k^2)$ | $O(k^2)$ | $O(k)$ | Polynomial-time delivery tour approximation |

## 8. Integrated Courier Optimization Workflow

```mermaid
flowchart TD
    A["1. Parcel Registration"] --> B["2. Parcel Prioritization (Sort)"]
    B --> C["3. Package Selection (0/1 Knapsack DP)"]
    C --> D["4. Extract Selected Destinations"]
    D --> E["5. All-Pairs Dijkstra Shortest Paths"]
    E --> F["6. Nearest Neighbor TSP Route"]
    F --> G["7. Consolidated Courier Plan"]
```

- **Key Design Rule:** Routes are computed strictly over the unique destinations of **selected** parcels, never rejected ones. Multiple parcels sharing a destination are grouped into a single stop. Unreachable destinations are flagged explicitly rather than silently omitted.

## 9. Testing & Verification

Automated tests were executed via `pytest`:
- **Result:** **79 passed, 0 failed** in `0.50s`
  - `test_sorting.py` (38 tests): Empty, single, sorted, reverse-sorted, duplicates, all 4 sort keys, 500-item stress test, equivalence across all 3 algorithms.
  - `test_knapsack.py` (17 tests): Empty, zero/negative capacity, invalid weights, oversized items, exact capacity, known optimal solutions, fractional weights, DP table dimensions.
  - `test_dijkstra.py` (10 tests): Single node, direct path, multi-path shortest, disconnected graphs, equal-distance paths, invalid source, negative-weight rejection, directed edges.
  - `test_tsp.py` (5 tests): Single/multiple stops, return-to-depot toggle, unreachable stops, deterministic alphabetical tie-breaking.
  - `test_integration.py` (3 tests): End-to-end optimization pipeline, infeasible capacity, unreachable parcel destination.
  - `test_api.py` (6 tests): Parcel CRUD, HTTP 422 validation, JSON import/export, location/edge CRUD, benchmark API.

## 10. Observed Performance Analysis
All benchmarks were measured in Python 3.14 using `time.perf_counter()` (median of 3 repetitions, dataset generation excluded):

| Algorithm | $n = 10$ | $n = 50$ | $n = 100$ | $n = 500$ |
|-----------|----------|----------|-----------|-----------|
| Merge Sort | 0.0396 ms | 0.1659 ms | 0.3052 ms | 2.0941 ms |
| Quick Sort | 0.0294 ms | 0.1515 ms | 0.2690 ms | 2.1514 ms |
| Insertion Sort | 0.0207 ms | 0.3438 ms | 1.1826 ms | 29.5603 ms |
| 0/1 Knapsack DP | 4.2688 ms | 21.6666 ms | 45.5337 ms | — |
| Dijkstra | 0.0157 ms | 0.0747 ms | 0.1590 ms | — |
| Nearest Neighbor TSP | 0.0156 ms | 0.1898 ms | 1.2212 ms | — |

**Analysis:** Insertion Sort is fastest at $n = 10$ due to low constant overhead, but degrades quadratically to `29.5603 ms` at $n = 500$ (~14× slower than Merge Sort and Quick Sort). Measured runtimes depend on host hardware, Python interpreter overhead, and graph density.

## 11. Sample Integrated Output
Running `/api/algorithms/optimize` on the 10-parcel sample manifest (`capacity = 15.0 kg`, `Warehouse` depot):
- **Selected Parcels:** 6 of 10 (`12.5 kg` packed, `83.33%` efficiency, `$1420.0` total value)
- **Route:** `Warehouse → Downtown Hub → Mall Junction → Tech District → City Hospital → Residential Zone A → Residential Zone B → Warehouse` (`49.3 km`, 7 legs)

## 12. Limitations & Future Scope
- **Limitations:** Parcel packing (Knapsack) and route sequencing (Nearest Neighbor TSP) are decoupled; while Knapsack guarantees optimal packing, Nearest Neighbor is a greedy heuristic and does not guarantee a globally optimal TSP tour.
- **Future Scope:** 2-opt / Christofides TSP refinement, multi-vehicle routing (VRP), and hard delivery time-window constraints.

## 13. Conclusion
Mini-Courier Planner successfully demonstrates how classical algorithmic paradigms—divide-and-conquer sorting, dynamic programming, greedy shortest-path graph search, and approximation heuristics—work together in a cohesive, production-structured web application.
