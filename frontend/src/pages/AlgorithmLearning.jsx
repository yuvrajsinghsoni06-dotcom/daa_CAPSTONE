import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Play } from 'lucide-react';
import { runSort, runKnapsack, runDijkstra, runTSP } from '../api/algorithms';
import toast from 'react-hot-toast';

const ALGO_DOCS = {
  merge: {
    name: 'Merge Sort',
    purpose: 'Stably sort parcels by priority, deadline, weight, or value in guaranteed O(n log n) time.',
    principle: 'Divide-and-Conquer: recursively split the array into halves, sort each half, and merge two sorted halves.',
    complexity: { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)' },
    pros: ['Guaranteed O(n log n) worst-case', 'Stable sort (preserves tie order)', 'Predictable performance'],
    cons: ['Requires O(n) auxiliary space', 'Slightly slower than Quick Sort in-cache for small arrays'],
    realWorld: 'Sorting large parcel manifests by delivery deadline where stability matters.',
    code: `def merge_sort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    return merge(left, right)`,
  },
  quick: {
    name: 'Quick Sort',
    purpose: 'Fast in-place parcel sorting using median-of-three pivot selection.',
    principle: 'Partition array around a pivot so smaller elements go left and larger go right, then recurse.',
    complexity: { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)' },
    pros: ['Very fast average case', 'Low memory overhead O(log n)', 'Cache-friendly'],
    cons: ['O(n²) worst-case on adversarial pivots', 'Not stable'],
    realWorld: 'High-speed in-memory sorting of shipment batches.',
    code: `def quick_sort(arr, low, high):
    if low < high:
        p = partition(arr, low, high)
        quick_sort(arr, low, p - 1)
        quick_sort(arr, p + 1, high)`,
  },
  insertion: {
    name: 'Insertion Sort',
    purpose: 'Simple adaptive sort ideal for small or nearly-sorted parcel lists.',
    principle: 'Builds sorted prefix one item at a time by shifting larger elements right.',
    complexity: { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
    pros: ['O(1) extra space', 'O(n) on nearly-sorted data', 'Stable and simple'],
    cons: ['O(n²) on large random/reverse datasets'],
    realWorld: 'Inserting late-arriving parcels into an already sorted manifest.',
    code: `def insertion_sort(arr):
    for i in range(1, len(arr)):
        key = arr[i]
        j = i - 1
        while j >= 0 and arr[j] > key:
            arr[j + 1] = arr[j]
            j -= 1
        arr[j + 1] = key`,
  },
  knapsack: {
    name: '0/1 Knapsack Dynamic Programming',
    purpose: 'Select optimal subset of parcels maximizing reward without exceeding vehicle capacity.',
    principle: 'Optimal substructure: dp[i][w] = max(dp[i-1][w], dp[i-1][w - w_i] + v_i).',
    complexity: { best: 'O(n·W)', avg: 'O(n·W)', worst: 'O(n·W)', space: 'O(n·W)' },
    pros: ['Guarantees globally optimal packing', 'Handles discrete 0/1 choices'],
    cons: ['Pseudo-polynomial: depends on scaled capacity W', 'High memory for huge W'],
    realWorld: 'Cargo loading, container packing, budget allocation.',
    code: `for i in range(1, n + 1):
    for w in range(W + 1):
        if weights[i-1] > w:
            dp[i][w] = dp[i-1][w]
        else:
            dp[i][w] = max(dp[i-1][w], dp[i-1][w - weights[i-1]] + values[i-1])`,
  },
  dijkstra: {
    name: "Dijkstra's Shortest Path",
    purpose: 'Find shortest-distance road paths from depot to all delivery points.',
    principle: 'Greedy relaxation using a min-heap priority queue (heapq) over non-negative edge weights.',
    complexity: { best: 'O((V+E) log V)', avg: 'O((V+E) log V)', worst: 'O((V+E) log V)', space: 'O(V+E)' },
    pros: ['Exact shortest paths', 'Works on sparse road graphs efficiently'],
    cons: ['Cannot handle negative edge weights'],
    realWorld: 'GPS navigation, courier routing, network packet routing.',
    code: `heap = [(0, source)]
while heap:
    d, u = heapq.heappop(heap)
    if d > dist[u]: continue
    for v, w in adj[u]:
        if d + w < dist[v]:
            dist[v] = d + w
            heapq.heappush(heap, (dist[v], v))`,
  },
  tsp: {
    name: 'Nearest Neighbor TSP Approximation',
    purpose: 'Generate a fast delivery tour visiting all selected destinations.',
    principle: 'Greedy heuristic: from current location, always move to the nearest unvisited destination.',
    complexity: { best: 'O(k²)', avg: 'O(k²)', worst: 'O(k²)', space: 'O(k)' },
    pros: ['Fast polynomial time vs O(k!) exact TSP', 'Easy to implement'],
    cons: ['Heuristic only; does not guarantee global optimum'],
    realWorld: 'Last-mile parcel delivery sequencing.',
    code: `current = depot
while unvisited:
    nxt = min(unvisited, key=lambda c: (dist[current][c], c))
    route.append(nxt)
    unvisited.remove(nxt)
    current = nxt`,
  },
};

export default function AlgorithmLearning() {
  const [active, setActive] = useState('merge');
  const [sampleInput, setSampleInput] = useState('5, 2, 4, 1, 3');
  const [traceSteps, setTraceSteps] = useState([]);
  const [stepIdx, setStepIdx] = useState(0);

  const info = ALGO_DOCS[active];

  const runDryRun = async () => {
    const nums = sampleInput
      .split(',')
      .map((s) => parseFloat(s.trim()))
      .filter((n) => !isNaN(n) && n > 0);
    if (nums.length === 0) return toast.error('Enter comma-separated positive numbers');

    const mockParcels = nums.map((val, idx) => ({
      id: idx + 1,
      name: `Item-${idx + 1}`,
      priority: Math.min(5, Math.max(1, Math.round(val))),
      weight: val,
      value: val * 10,
      deadline: '2025-01-01',
    }));

    try {
      if (['merge', 'quick', 'insertion'].includes(active)) {
        const res = await runSort({ algorithm: active, parcels: mockParcels, sort_by: 'weight', order: 'asc' });
        setTraceSteps(res.steps || []);
        setStepIdx(0);
        toast.success(`Loaded ${res.steps?.length || 0} live trace steps`);
      } else if (active === 'knapsack') {
        const res = await runKnapsack({ capacity: Math.max(5, Math.round(nums.reduce((a, b) => a + b, 0) / 2)), parcels: mockParcels });
        setTraceSteps(res.steps || []);
        setStepIdx(0);
        toast.success(`Loaded ${res.steps?.length || 0} DP steps`);
      } else if (active === 'dijkstra') {
        const sampleGraph = {
          locations: [{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }],
          edges: [
            { from_location: 'A', to_location: 'B', distance: nums[0] || 2, is_directed: false },
            { from_location: 'B', to_location: 'C', distance: nums[1] || 3, is_directed: false },
            { from_location: 'A', to_location: 'C', distance: (nums[0] || 2) + (nums[1] || 3) + 4, is_directed: false },
            { from_location: 'C', to_location: 'D', distance: nums[2] || 4, is_directed: false },
          ],
        };
        const res = await runDijkstra({ source: 'A', target: 'D', graph: sampleGraph });
        setTraceSteps(res.steps || []);
        setStepIdx(0);
        toast.success(`Loaded ${res.steps?.length || 0} live Dijkstra steps`);
      } else {
        const sampleGraph = {
          locations: [{ name: 'Depot' }, { name: 'Stop1' }, { name: 'Stop2' }, { name: 'Stop3' }],
          edges: [
            { from_location: 'Depot', to_location: 'Stop1', distance: nums[0] || 3, is_directed: false },
            { from_location: 'Stop1', to_location: 'Stop2', distance: nums[1] || 4, is_directed: false },
            { from_location: 'Stop2', to_location: 'Stop3', distance: nums[2] || 2, is_directed: false },
            { from_location: 'Stop3', to_location: 'Depot', distance: nums[3] || 5, is_directed: false },
          ],
        };
        const res = await runTSP({ depot: 'Depot', destinations: ['Stop1', 'Stop2', 'Stop3'], graph: sampleGraph });
        setTraceSteps(res.legs?.map((l) => ({ step: l.leg_number, action: `Move ${l.from} -> ${l.to}`, distance_km: l.distance })) || []);
        setStepIdx(0);
        toast.success(`Loaded ${res.legs?.length || 0} live TSP route legs`);
      }
    } catch {
      toast.error('Dry run failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Algorithm Learning & Interactive Dry-Run</h2>
        <p className="text-sm text-slate-500">Study working principles, complexity, Python code, and step through live backend traces.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {Object.entries(ALGO_DOCS).map(([key, val]) => (
          <button
            key={key}
            onClick={() => { setActive(key); setTraceSteps([]); setStepIdx(0); }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border ${
              active === key ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            {val.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border p-5 space-y-4 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900">{info.name}</h3>
          <p className="text-sm text-slate-700"><strong>Purpose:</strong> {info.purpose}</p>
          <p className="text-sm text-slate-700"><strong>Principle:</strong> {info.principle}</p>
          <p className="text-sm text-slate-700"><strong>Real-World Use:</strong> {info.realWorld}</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-2.5 bg-slate-50 rounded-lg"><div className="text-slate-400">Best</div><div className="font-bold">{info.complexity.best}</div></div>
            <div className="p-2.5 bg-slate-50 rounded-lg"><div className="text-slate-400">Average</div><div className="font-bold">{info.complexity.avg}</div></div>
            <div className="p-2.5 bg-slate-50 rounded-lg"><div className="text-slate-400">Worst</div><div className="font-bold">{info.complexity.worst}</div></div>
            <div className="p-2.5 bg-slate-50 rounded-lg"><div className="text-slate-400">Space</div><div className="font-bold">{info.complexity.space}</div></div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <div className="font-semibold text-emerald-700 mb-1">Advantages</div>
              <ul className="list-disc pl-4 space-y-1 text-slate-600">{info.pros.map((p, i) => <li key={i}>{p}</li>)}</ul>
            </div>
            <div>
              <div className="font-semibold text-rose-700 mb-1">Limitations</div>
              <ul className="list-disc pl-4 space-y-1 text-slate-600">{info.cons.map((c, i) => <li key={i}>{c}</li>)}</ul>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-5 space-y-4 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900">Python Implementation</h3>
          <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg text-xs overflow-x-auto">{info.code}</pre>

          <div className="border-t pt-4 space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">
              {['dijkstra', 'tsp'].includes(active)
                ? 'Interactive Dry-Run (Edge Weights)'
                : 'Interactive Dry-Run (Parcel Weights)'}
            </h4>
            <div className="flex gap-2">
              <input
                value={sampleInput}
                onChange={(e) => setSampleInput(e.target.value)}
                placeholder={['dijkstra', 'tsp'].includes(active) ? 'Edge weights e.g. 2, 3, 4, 5' : 'Weights e.g. 5, 2, 4, 1, 3'}
                className="flex-1 px-3 py-1.5 border rounded-lg text-sm"
              />
              <button onClick={runDryRun} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium transition">
                <Play className="w-3.5 h-3.5" /> Start Trace
              </button>
            </div>

            {traceSteps.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">Step {stepIdx + 1} of {traceSteps.length}</span>
                  <div className="flex gap-1.5">
                    <button aria-label="Previous step" disabled={stepIdx <= 0} onClick={() => setStepIdx(stepIdx - 1)} className="p-1.5 border rounded disabled:opacity-40 hover:bg-slate-50"><ChevronLeft className="w-4 h-4" /></button>
                    <button aria-label="Next step" disabled={stepIdx >= traceSteps.length - 1} onClick={() => setStepIdx(stepIdx + 1)} className="p-1.5 border rounded disabled:opacity-40 hover:bg-slate-50"><ChevronRight className="w-4 h-4" /></button>
                    <button aria-label="Restart trace" onClick={() => setStepIdx(0)} className="p-1.5 border rounded hover:bg-slate-50"><RotateCcw className="w-4 h-4" /></button>
                  </div>
                </div>
                <pre className="bg-slate-100 p-3 rounded-lg text-xs font-mono overflow-x-auto">
                  {JSON.stringify(traceSteps[stepIdx], null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
