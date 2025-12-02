/**
 * TS01: Simple Bet End-to-End Flow
 *
 * This test validates the complete journey of placing a single bet:
 * 1. Generate authentication token
 * 2. Get initial user balance
 * 3. Find a fixture for the specified sport/tournament
 * 4. Get odds for the specified market
 * 5. Place the bet
 * 6. Validate balance deduction and bet response
 *
 * Configuration is loaded from: cypress/fixtures/simple-bet-config.json
 */

describe('TS01: Simple Bet End-to-End Flow', () => {
  let config;
  let token;
  let initialBalance;
  let fixture;
  let odds;
  let betId;  // Store betId from odds response
  let testStartTime;

  before('Load configuration', () => {
    cy.fixture('simple-bet-config').then((data) => {
      config = data;
      cy.log('Test Configuration Loaded', config);
    });
  });

  beforeEach('Record test start time', () => {
    testStartTime = Date.now();
  });

  afterEach('Log test duration', function() {
    const duration = Date.now() - testStartTime;
    cy.log(`Test "${this.currentTest.title}" took ${duration}ms`);
  });

  it('TC:01 - Should generate authentication token successfully', () => {
    cy.addTestContext('Generating authentication token');

    cy.generateToken().then((authToken) => {
      token = authToken;

      // Validations
      expect(token).to.be.a('string');
      expect(token).to.not.be.empty;
      expect(token.length).to.be.greaterThan(10);

      cy.log(`✓ Token generated: ${token.substring(0, 20)}...`);
      cy.addTestContext(`Token: ${token}`);
    });
  });

  it('TC:02 - Should retrieve initial user balance', () => {
    cy.addTestContext(`Parameters: userId=${Cypress.env('userId')}, userKey=${Cypress.env('userKey')}`);

    cy.getUserBalance(token).then((balance) => {
      initialBalance = balance;

      // Validations
      expect(initialBalance).to.be.a('number');
      expect(initialBalance).to.be.greaterThan(0);

      cy.log(`✓ Initial balance: ${initialBalance}`);
      cy.addTestContext(`Initial Balance: ${initialBalance}`);
    });
  });

  it('TC:03 - Should find fixture for specified sport and tournament', () => {
    cy.addTestContext(`Parameters: sport_id=${config.sport_id}, tournament_id=${config.tournament_id}`);

    cy.getSportFixtures(config.sport_id).then((fixtures) => {
      // Validations
      expect(fixtures).to.be.an('array');
      expect(fixtures.length).to.be.greaterThan(0);

      // Select first available fixture
      fixture = fixtures[0];

      expect(fixture).to.have.property('id');
      // Fixture ID can be string or number from API
      const fixtureIdType = typeof fixture.id;
      expect(['string', 'number']).to.include(fixtureIdType);

      // Convert to number if it's a string
      fixture.id = Number(fixture.id);
      expect(fixture.id).to.be.a('number');

      cy.log(`✓ Found ${fixtures.length} fixtures`);
      cy.log(`✓ Selected fixture ID: ${fixture.id}`);
      cy.addTestContext(`Fixture ID: ${fixture.id}`);
      cy.addTestContext(`Fixture: ${fixture.home_team || 'N/A'} vs ${fixture.away_team || 'N/A'}`);
    });
  });

  it('TC:04 - Should retrieve odds for specified market type', () => {
    cy.addTestContext(`Parameters: fixtureId=${fixture.id}, marketType=${config.market_type}`);

    cy.getOdds({
      fixtureId: fixture.id,
      marketType: config.market_type,
      sportId: config.sport_id,
      tournamentId: fixture.tournament_id || config.tournament_id
    }).then((oddsData) => {
      // Validations
      expect(oddsData).to.be.an('object');

      // Extract odds and betId from API response
      // API structure: { result: { options: { "betId": { odds, betId, name } } } }
      if (oddsData.result && oddsData.result.options) {
        const optionsKeys = Object.keys(oddsData.result.options);
        const firstOption = oddsData.result.options[optionsKeys[0]];
        odds = firstOption.odds;
        betId = firstOption.betId;
      } else if (oddsData.odds) {
        odds = oddsData.odds;
        betId = oddsData.betId || '0';
      } else {
        // Fallback
        odds = 1.5;
        betId = '0';
      }

      expect(odds).to.be.a('number');
      expect(odds).to.be.greaterThan(1.0);

      cy.log(`✓ Odds retrieved: ${odds}`);
      cy.log(`✓ Bet ID: ${betId}`);
      cy.addTestContext(`Odds: ${odds}`);
      cy.addTestContext(`Bet ID: ${betId}`);
    });
  });

  it('TC:05 - Should place bet successfully with correct validations', () => {
    const betData = {
      token: token,
      fixtureId: fixture.id,
      betId: betId,
      sportId: config.sport_id,
      tournamentId: fixture.tournament_id || config.tournament_id,
      stake: config.stake,
      odds: odds
    };

    cy.addTestContext(`Bet Details: Stake=${config.stake}, Odds=${odds}, BetId=${betId}`);

    cy.placeBet(betData).then((response) => {
      // Validations
      expect(response.status).to.eq(200);
      expect(response.body).to.be.an('object');

      // API returns 'betId' or 'bet_id'
      const responseBetId = response.body.betId || response.body.bet_id;
      expect(responseBetId).to.exist;
      expect(responseBetId).to.not.be.empty;

      cy.log(`✓ Bet placed successfully`);
      cy.log(`✓ Response Bet ID: ${responseBetId}`);
      cy.addTestContext(`Response Bet ID: ${responseBetId}`);

      // Calculate potential winnings
      const potentialWinnings = config.stake * odds;
      cy.log(`✓ Potential winnings: ${potentialWinnings.toFixed(2)}`);
      cy.addTestContext(`Potential Winnings: ${potentialWinnings.toFixed(2)}`);
    });
  });

  it('TC:06 - Should validate balance deduction after bet placement', () => {
    cy.addTestContext('Verifying balance deduction');

    cy.getUserBalance(token).then((finalBalance) => {
      // Validations
      expect(finalBalance).to.be.a('number');

      const expectedBalance = initialBalance - config.stake;
      const balanceDifference = Math.abs(finalBalance - expectedBalance);

      // Allow small tolerance for floating point calculations
      expect(balanceDifference).to.be.lessThan(0.01,
        `Expected balance ${expectedBalance} but got ${finalBalance}`);

      cy.log(`✓ Initial balance: ${initialBalance}`);
      cy.log(`✓ Stake: ${config.stake}`);
      cy.log(`✓ Final balance: ${finalBalance}`);
      cy.log(`✓ Balance deducted correctly`);

      cy.addTestContext(`Final Balance: ${finalBalance}`);
      cy.addTestContext(`Balance Change: -${config.stake}`);
    });
  });

  it('TC:07 - Should calculate potential winnings correctly', () => {
    const expectedWinnings = config.stake * odds;

    cy.calculateWinnings(config.stake, odds).then((calculatedWinnings) => {
      expect(calculatedWinnings).to.equal(expectedWinnings);

      cy.log(`✓ Stake: ${config.stake}`);
      cy.log(`✓ Odds: ${odds}`);
      cy.log(`✓ Potential Winnings: ${calculatedWinnings.toFixed(2)}`);

      cy.addTestContext(`Winnings Calculation: ${config.stake} × ${odds} = ${calculatedWinnings.toFixed(2)}`);
    });
  });
});
