from app.algorithms.sorting import merge_sort, quick_sort, insertion_sort
from app.algorithms.knapsack import knapsack_01
from app.algorithms.dijkstra import build_adjacency_list, dijkstra
from app.algorithms.tsp import nearest_neighbor_tsp
from app.algorithms.benchmark import generate_parcel_dataset

# Test sorting
parcels = [{'id':1,'priority':3,'weight':5,'value':100},{'id':2,'priority':5,'weight':2,'value':200},{'id':3,'priority':1,'weight':8,'value':50}]
ms,_,t = merge_sort(parcels,'priority','desc')
assert ms[0]['priority']==5, 'merge sort failed'
qs,_,t2 = quick_sort(parcels,'weight','asc')
assert qs[0]['weight']==2, 'quick sort failed'
ins,_,t3 = insertion_sort(parcels,'value','desc')
assert ins[0]['value']==200, 'insertion sort failed'
print('Sorting functional: OK')

# Test knapsack
p2 = [{'id':1,'name':'A','weight':2.0,'value':6},{'id':2,'name':'B','weight':3.0,'value':10},{'id':3,'name':'C','weight':4.0,'value':4}]
r = knapsack_01(p2, 5.0)
assert r['optimal_value']==16, 'knapsack optimal value wrong: ' + str(r['optimal_value'])
print('Knapsack functional: OK')

# Test dijkstra
locs=[{'name':'A'},{'name':'B'},{'name':'C'}]
edges=[{'from_location':'A','to_location':'B','distance':1,'is_directed':False},{'from_location':'B','to_location':'C','distance':2,'is_directed':False}]
g=build_adjacency_list(locs,edges)
res=dijkstra(g,'A','C')
assert res['path']==['A','B','C'], 'path wrong: ' + str(res['path'])
assert res['path_distance']==3, 'distance wrong: ' + str(res['path_distance'])
print('Dijkstra functional: OK')

# Test TSP
dm={'A':{'A':0,'B':1,'C':3},'B':{'A':1,'B':0,'C':2},'C':{'A':3,'B':2,'C':0}}
tsp=nearest_neighbor_tsp('A',['B','C'],dm,return_to_depot=True)
assert tsp['is_complete']==True, 'TSP incomplete'
print('TSP functional: OK')

# Test benchmark data generation
ds=generate_parcel_dataset(10)
assert len(ds)==10
print('Benchmark dataset gen: OK')
print('ALL TESTS PASSED')
