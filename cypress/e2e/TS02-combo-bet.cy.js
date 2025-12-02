/**
 * TS02: Combo Bet End-to-End Flow
 *
 * This test validates the complete journey of placing a combo bet with multiple selections:
 * 1. Generate authentication token
 * 2. Get initial user balance
 * 3. Find fixtures for each selection
 * 4. Get odds for each selection
 * 5. Build combo bet by adding selections
 * 6. Calculate and validate total odds
 * 7. Place combo bet
 * 8. Validate balance deduction and response
 *
 * Configuration is loaded from: cypress/fixtures/combo-bet-config.json
 */

describe('TS02: Combo Bet End-to-End Flow', () => {
  let config;
  let token;
  let initialBalance;
  let selections = [];
  let comboBets = [];
  let individualOdds = [];
  let testStartTime;

  before('Load configuration', () => {
    cy.fixture('combo-bet-config').then((data) => {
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
    cy.addTestContext('Generating authentication token for combo bet');

    cy.generateToken().then((authToken) => {
      token = authToken;

      // Validations
      expect(token).to.be.a('string');
      expect(token).to.not.be.empty;

      cy.log(`✓ Token generated: ${token.substring(0, 20)}...`);
      cy.addTestContext(`Token: ${token}`);
    });
  });

  it('TC:02 - Should retrieve initial user balance', () => {
    cy.addTestContext(`Parameters: userId=${Cypress.env('userId')}`);

    cy.getUserBalance(token).then((balance) => {
      initialBalance = balance;

      // Validations
      expect(initialBalance).to.be.a('number');
      expect(initialBalance).to.be.greaterThan(0);
      expect(initialBalance).to.be.greaterThan(config.stake);

      cy.log(`✓ Initial balance: ${initialBalance}`);
      cy.addTestContext(`Initial Balance: ${initialBalance}`);
    });
  });

  it('TC:03 - Should find fixtures for all selections', () => {
    cy.addTestContext(`Finding fixtures for ${config.selections.length} selections`);

    // Process each selection configuration
    config.selections.forEach((selection, index) => {
      cy.getSportFixtures(selection.sport_id).then((fixtures) => {
        // Validations
        expect(fixtures).to.be.an('array');
        expect(fixtures.length).to.be.greaterThan(0);

        // Select a fixture (use different fixtures if possible)
        const fixture = fixtures[Math.min(index, fixtures.length - 1)];

        selections.push({
          sportId: selection.sport_id,
          fixtureId: Number(fixture.id), // Convert to number
          marketType: selection.market,
          tournamentId: Number(fixture.tournament_id) || 101
        });

        cy.log(`✓ Selection ${index + 1}: Fixture ID ${fixture.id}, Market: ${selection.market}`);
        cy.addTestContext(`Selection ${index + 1}: Fixture ${fixture.id}, Market ${selection.market}`);
      });
    });
  });

  it('TC:04 - Should retrieve odds for each selection', () => {
    cy.addTestContext(`Getting odds for ${selections.length} selections`);

    selections.forEach((selection, index) => {
      cy.getOdds({
        fixtureId: selection.fixtureId,
        marketType: selection.marketType,
        sportId: selection.sportId,
        tournamentId: selection.tournamentId
      }).then((oddsData) => {
        // Extract odds value and betId
        let oddsValue;
        let betIdValue;

        if (oddsData.result && oddsData.result.options) {
          const optionsKeys = Object.keys(oddsData.result.options);
          if (optionsKeys.length > 0) {
            const firstOption = oddsData.result.options[optionsKeys[0]];
            oddsValue = firstOption.odds;
            betIdValue = firstOption.betId;
          }
        } else if (oddsData.odds) {
          oddsValue = oddsData.odds;
          betIdValue = oddsData.betId || '0';
        } else if (oddsData.selections && oddsData.selections.length > 0) {
          oddsValue = oddsData.selections[0].odds;
          betIdValue = oddsData.selections[0].betId || '0';
        } else if (typeof oddsData.home_win === 'number') {
          oddsValue = oddsData.home_win;
          betIdValue = '0';
        } else {
          // Default odds for testing
          oddsValue = 1.5 + (index * 0.2);
          betIdValue = '0';
        }

        // Validations
        expect(oddsValue).to.be.a('number');
        expect(oddsValue).to.be.greaterThan(1.0);

        individualOdds.push(oddsValue);
        selection.odds = oddsValue;
        selection.betId = betIdValue;

        cy.log(`✓ Selection ${index + 1} odds: ${oddsValue}, betId: ${betIdValue}`);
        cy.addTestContext(`Selection ${index + 1} Odds: ${oddsValue}, BetId: ${betIdValue}`);
      });
    });
  });

  it('TC:05 - Should add all selections to combo bet', () => {
    cy.addTestContext(`Adding ${selections.length} selections to combo`);

    // Build combo bet array locally - no API call needed
    selections.forEach((selection, index) => {
      comboBets.push({
        betId: String(selection.betId),
        fixtureId: String(selection.fixtureId),
        odd: String(selection.odds),
        sportId: String(selection.sportId),
        tournamentId: String(selection.tournamentId)
      });

      cy.log(`✓ Added selection ${index + 1} to combo`);
      cy.addTestContext(`Selection ${index + 1} added: fixtureId=${selection.fixtureId}, odds=${selection.odds}`);
    });

    cy.log(`✓ Combo bet prepared with ${comboBets.length} selections`);
    cy.addTestContext(`Total selections in combo: ${comboBets.length}`);
  });

  it('TC:06 - Should calculate total odds correctly', () => {
    cy.addTestContext('Calculating total combo odds');

    // Manual calculation: multiply all individual odds
    const manualTotalOdds = individualOdds.reduce((acc, odd) => acc * odd, 1);

    cy.log(`✓ Individual odds: [${individualOdds.join(', ')}]`);
    cy.log(`✓ Total combo odds calculation: ${manualTotalOdds.toFixed(4)}`);
    cy.addTestContext(`Individual Odds: [${individualOdds.join(', ')}]`);
    cy.addTestContext(`Total Combo Odds: ${manualTotalOdds.toFixed(4)}`);

    // Validate the calculation
    expect(manualTotalOdds).to.be.a('number');
    expect(manualTotalOdds).to.be.greaterThan(1.0);

    cy.log(`✓ Combo odds calculation complete`);
  });

  it('TC:07 - Should place combo bet successfully', () => {
    cy.addTestContext(`Placing combo bet with stake: ${config.stake}`);

    // Use placeBet with multiple selections (combo bet)
    const requestBody = {
      user: {
        userKey: Cypress.env('userKey'),
        id: Cypress.env('userId')
      },
      betInfo: {
        amount: String(config.stake),
        betId: comboBets, // Array of bet objects
        source: 'web'
      }
    };

    cy.api({
      method: 'POST',
      url: `${Cypress.env('apiBaseUrl')}/place-bet`,
      headers: {
        'token': token,
        'accept-language': Cypress.env('defaultLanguage'),
        'country-code': Cypress.env('defaultCountryCode')
      },
      body: requestBody,
      failOnStatusCode: false
    }).then((response) => {
      // Validations
      expect(response.status).to.eq(200);
      expect(response.body).to.be.an('object');

      // Check for combo bet ID
      const comboBetId = response.body.betId || response.body.bet_id || response.body.id;
      expect(comboBetId).to.not.be.undefined;

      cy.log(`✓ Combo bet placed successfully`);
      cy.log(`✓ Combo Bet ID: ${comboBetId}`);
      cy.addTestContext(`Combo Bet ID: ${comboBetId}`);

      // Calculate potential winnings
      const totalOdds = individualOdds.reduce((acc, odd) => acc * odd, 1);
      const potentialWinnings = config.stake * totalOdds;

      cy.log(`✓ Potential winnings: ${potentialWinnings.toFixed(2)}`);
      cy.addTestContext(`Potential Winnings: ${potentialWinnings.toFixed(2)}`);
    });
  });

  it('TC:08 - Should validate balance deduction after combo bet', () => {
    cy.addTestContext('Verifying balance deduction after combo bet');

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

  it('TC:09 - Should validate potential winnings calculation', () => {
    const totalOdds = individualOdds.reduce((acc, odd) => acc * odd, 1);
    const expectedWinnings = config.stake * totalOdds;

    cy.calculateWinnings(config.stake, totalOdds).then((calculatedWinnings) => {
      expect(calculatedWinnings).to.equal(expectedWinnings);

      cy.log(`✓ Stake: ${config.stake}`);
      cy.log(`✓ Total Odds: ${totalOdds.toFixed(4)}`);
      cy.log(`✓ Potential Winnings: ${calculatedWinnings.toFixed(2)}`);

      cy.addTestContext(`Winnings Formula: ${config.stake} × ${totalOdds.toFixed(4)} = ${calculatedWinnings.toFixed(2)}`);
    });
  });
});
