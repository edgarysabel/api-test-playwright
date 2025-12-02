# Test Plan

## Test Coverage

**28 test cases** across 3 E2E flows

### TS01: Simple Bet (7 tests)
1. Generate auth token
2. Get user balance
3. Find fixture
4. Get odds
5. Place bet
6. Verify balance deduction
7. Calculate winnings

### TS02: Combo Bet (9 tests)
1. Generate auth token
2. Get user balance
3. Find fixtures for all selections
4. Get odds for each selection
5. Build combo bet
6. Calculate total odds
7. Place combo bet
8. Verify balance deduction
9. Calculate combo winnings

### TS03: Error Validation (12 tests)

**Authentication:**
- Missing token
- Invalid token

**Invalid Data:**
- Negative stakes
- Zero stake
- Invalid fixture IDs
- Invalid market types

**Balance:**
- Stake exceeds balance

**Combo Bets:**
- Empty selections
- Invalid fixture in combo

**Data Validation:**
- Non-existent fixture odds
- Invalid tournament

**Error Quality:**
- Meaningful error messages

## Test Data

All configurable via JSON:

**simple-bet-config.json**
```json
{
  "sport_id": 1,
  "tournament_id": 101,
  "market_type": "1X2",
  "stake": 100.00
}
```

**combo-bet-config.json**
```json
{
  "selections": [
    {"sport_id": 1, "market": "1X2"},
    {"sport_id": 1, "market": "Over/Under"},
    {"sport_id": 2, "market": "Spread"}
  ],
  "stake": 50.00
}
```

**error-tests-config.json**
```json
{
  "invalid_stakes": [-10, 0, 999999],
  "invalid_fixture_ids": [0, -1, 999999],
  "invalid_market_types": ["INVALID", "", "12345"],
  "insufficient_balance_multiplier": 1000
}
```

## API Endpoints Tested

- POST `/auth/generate_token`
- GET `/auth/get_user_balance`
- GET `/sports/fixtures`
- GET `/sports/sports-fixtures`
- GET `/sports/odds`
- POST `/place-bet`

## Results

All tests passing. Reports in `cypress/reports/`

API validation issues documented in `API_VALIDATION_ISSUES.md`
