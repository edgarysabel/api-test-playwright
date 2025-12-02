# Test Naming Convention

## Format

**Files:** `TS##-description.cy.js`
- TS01-simple-bet.cy.js
- TS02-combo-bet.cy.js
- TS03-error-validation.cy.js

**Describe blocks:** `TS##: Description`
```javascript
describe('TS01: Simple Bet End-to-End Flow', () => {
```

**Test cases:** `TC:## - Should do something`
```javascript
it('TC:01 - Should generate authentication token successfully', () => {
```

## Test Cases

### TS01: Simple Bet (7 tests)
- TC:01 - Generate authentication token
- TC:02 - Retrieve initial user balance
- TC:03 - Find fixture for sport/tournament
- TC:04 - Retrieve odds for market type
- TC:05 - Place bet with validations
- TC:06 - Validate balance deduction
- TC:07 - Calculate potential winnings

### TS02: Combo Bet (9 tests)
- TC:01 - Generate authentication token
- TC:02 - Retrieve initial user balance
- TC:03 - Find fixtures for all selections
- TC:04 - Retrieve odds for each selection
- TC:05 - Add all selections to combo
- TC:06 - Calculate total odds correctly
- TC:07 - Place combo bet successfully
- TC:08 - Validate balance deduction
- TC:09 - Validate potential winnings

### TS03: Error Validation (12 tests)
- TC:01 - Reject bet without auth token
- TC:02 - Reject balance request with invalid token
- TC:03 - Reject bets with negative stakes
- TC:04 - Reject bets with zero stake
- TC:05 - Reject bets with invalid fixture IDs
- TC:06 - Reject bets with invalid market types
- TC:07 - Reject bet when stake exceeds balance
- TC:08 - Reject combo bet with empty selections
- TC:09 - Handle invalid fixture in combo bet
- TC:10 - Handle non-existent fixture odds
- TC:11 - Handle invalid tournament fixtures
- TC:12 - Provide meaningful error messages

## Benefits

- Easy to reference: "TS01:TC:05"
- Consistent naming across all tests
- Clear in reports and logs
- Professional standard
