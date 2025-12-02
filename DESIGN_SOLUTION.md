# Real-Time Data Integration Design

## Problem

Design a system that receives real-time sportsbook data via WebSocket (fixtures, odds, bets) and stores it for historical analysis. Handles thousands of updates per minute.

## Architecture

```
WebSocket API
     ↓
[Connection Manager] ← Handles reconnection, health checks
     ↓
[Message Queue - Kafka] ← Buffer for high volume
     ↓
[Stream Processors] ← Parse, validate, enrich data
     ↓
   ┌─┴─┐
   │   │
   ↓   ↓
[TimescaleDB]  [MongoDB]
Time-series    Documents
   ↓             ↓
[Redis Cache] ← Fast reads
```

## Components

### 1. WebSocket Layer
**Tech:** Node.js with `ws` library
**Why:** Non-blocking, handles many connections, auto-reconnect

```javascript
const ws = new WebSocket(apiUrl);
ws.on('message', data => kafka.send('raw-events', data));
ws.on('close', () => reconnect());
```

### 2. Message Queue
**Tech:** Apache Kafka
**Why:**
- Handles millions of messages/sec
- Guarantees order
- Replay capability for failures

**Topics:**
- `fixture-updates` - Game status changes
- `odds-changes` - Price updates
- `bet-placements` - User bets

### 3. Stream Processing
**Tech:** Kafka Streams / Flink
**Why:** Real-time transformation, filtering, enrichment

```javascript
stream
  .filter(valid)
  .map(enrich)
  .to('processed-events');
```

### 4. Storage

**TimescaleDB** (for time-series data)
- Odds history
- Price movements
- Query: "Show odds changes last 24h"
- Auto-partitioning by time
- Fast time-range queries

**MongoDB** (for documents)
- Full fixture details
- Bet metadata
- Flexible schema for varying data
- Good for nested objects

**Redis** (for cache)
- Latest odds
- Active fixtures
- Sub-millisecond reads
- TTL for auto-cleanup

### 5. Data Models

**Odds Change Event:**
```json
{
  "timestamp": "2025-12-02T10:30:45Z",
  "fixture_id": 12345,
  "market": "1X2",
  "old_odds": 2.5,
  "new_odds": 2.8,
  "provider": "provider_a"
}
```

**Fixture Update:**
```json
{
  "fixture_id": 12345,
  "status": "live",
  "score": {"home": 1, "away": 0},
  "minute": 37
}
```

## Scaling Strategy

**Horizontal:**
- Multiple WebSocket clients (load balanced)
- Kafka partitions by fixture_id
- Multiple stream processors
- TimescaleDB read replicas

**Vertical:**
- Batch inserts (every 100ms)
- Compression for old data
- Redis cluster for cache
- SSD storage for TimescaleDB

**Throughput:**
- 10,000 messages/sec per Kafka partition
- TimescaleDB: 150k inserts/sec
- Redis: 100k ops/sec

## Error Handling

1. **WebSocket disconnects** → Auto-reconnect with exponential backoff
2. **Kafka unavailable** → Buffer in memory (max 10k), then drop oldest
3. **DB write fails** → Retry with dead-letter queue
4. **Invalid data** → Log to error topic, don't block stream

## Monitoring

- WebSocket connection health
- Kafka lag (messages behind)
- Database write latency
- Cache hit rate
- Message processing time

**Alerts:**
- Lag > 10,000 messages
- Connection down > 30s
- Write latency > 500ms

## Example Query

"Show odds changes for fixture 12345 in last hour"
```sql
SELECT timestamp, old_odds, new_odds
FROM odds_changes
WHERE fixture_id = 12345
  AND timestamp > NOW() - INTERVAL '1 hour'
ORDER BY timestamp DESC;
```

## Why This Design?

- **Kafka** decouples ingestion from processing
- **TimescaleDB** optimized for time-series queries
- **MongoDB** handles flexible fixture data
- **Redis** provides fast reads for APIs
- **Horizontal scaling** at every layer
- **No data loss** with Kafka persistence

## Trade-offs

**Pros:**
- Handles millions of events
- Fast queries
- Fault tolerant
- Easy to scale

**Cons:**
- Complex infrastructure
- Multiple databases to maintain
- Higher operational cost

For smaller volume (<1000 msg/sec), could simplify to just PostgreSQL + Redis.
