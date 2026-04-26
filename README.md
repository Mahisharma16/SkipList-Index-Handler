# Skiplist Index Handler

Production-like Skiplist-based indexing system built with Node.js, Express and MongoDB.

**Theory**
- Skiplist is a probabilistic balanced data structure that maintains multiple levels of linked lists. Each node has multiple forward pointers; higher levels skip more nodes. Search/insert/delete average O(log n), worst-case O(n).

**Architecture**
- In-memory `SkipList` acts as indexing layer.
- MongoDB stores canonical data (`Item` collection).
- Express provides REST API; controllers sync between DB and skiplist.

Architecture diagram (simplified):

Client <-> Express API <-> Controllers <-> MongoDB
                       |
                       +-> In-memory SkipList (index)

![Architecture](diagrams/architecture.svg)

**API**
- POST /api/insert  { key, value } -> upsert item and index
- DELETE /api/delete/:key -> delete from DB and index
- GET /api/search/:key -> search index (fallback to DB)
- GET /api/range?min=&max= -> range query from index

**Time Complexity**
- Skiplist search/insert/delete: average O(log n), worst O(n)
- Range query: O(log n + k), k = number of results

**Performance**
- See `scripts/benchmark.js` — compares linear array find vs skiplist search.

**Run locally**
1. Install dependencies:
```
npm install
```
2. Set `MONGO_URI` env var if you want to override default. Default is in `.env`.
3. Start server:
```
npm run dev
```
4. Run benchmark:
```
npm run benchmark
```
5. Run probability test (Unix):
```
npm run test-prob
```

**Postman**
- See `postman_collection.json` for sample requests.


###
# Insert (POST)
Invoke-RestMethod -Uri http://localhost:3000/api/insert -Method POST -ContentType 'application/json' -Body '{"key":"1","value":{"name":"Alice"}}'

# Search (GET)
Invoke-RestMethod -Uri http://localhost:3000/api/search/1 -Method GET

# Range (GET)
Invoke-RestMethod -Uri 'http://localhost:3000/api/range?min=1&max=10' -Method GET

# Delete (DELETE)
Invoke-RestMethod -Uri http://localhost:3000/api/delete/1 -Method DELETE


#####
# Insert
curl -X POST -H "Content-Type: application/json" -d '{"key":"1","value":{"name":"Alice"}}' http://localhost:3000/api/insert

# Search
curl http://localhost:3000/api/search/1

# Range
curl "http://localhost:3000/api/range?min=1&max=10"

# Delete
curl -X DELETE http://localhost:3000/api/delete/1