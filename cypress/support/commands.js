/**
 * Custom Cypress Commands for ChatBet API Testing
 */

/**
 * Add context to test for better reporting
 * @param {string} context - Context message
 */
Cypress.Commands.add('addTestContext', (context) => {
  cy.log(context);
  // This is a helper for logging context in reports
  // Mochawesome will capture cy.log() output
});

/**
 * Take screenshot for report documentation
 * @param {string} name - Screenshot name
 */
Cypress.Commands.add('captureScreenshot', (name) => {
  const testName = Cypress.currentTest.title.replace(/[^a-z0-9]/gi, '_');
  cy.screenshot(`${testName}_${name}`, { capture: 'runner' });
});

/**
 * Generate authentication token
 * @returns {Cypress.Chainable<string>} Authentication token
 */
Cypress.Commands.add('generateToken', () => {
  return cy.api({
    method: 'POST',
    url: `${Cypress.env('apiBaseUrl')}/auth/generate_token`,
    failOnStatusCode: false
  }).then((response) => {
    expect(response.status).to.eq(200);
    expect(response.body).to.have.property('token');
    expect(response.body.token).to.be.a('string');
    expect(response.body.token).to.not.be.empty;
    return response.body.token;
  });
});

/**
 * Get user balance
 * @param {string} token - Authentication token
 * @returns {Cypress.Chainable<number>} User balance
 */
Cypress.Commands.add('getUserBalance', (token) => {
  return cy.api({
    method: 'GET',
    url: `${Cypress.env('apiBaseUrl')}/auth/get_user_balance`,
    headers: {
      'token': token
    },
    qs: {
      userId: Cypress.env('userId'),
      userKey: Cypress.env('userKey')
    },
    failOnStatusCode: false
  }).then((response) => {
    expect(response.status).to.eq(200);
    // API returns money or playableBalance field
    const balance = response.body.money || response.body.playableBalance || response.body.balance;
    expect(balance).to.be.a('number');
    return balance;
  });
});

/**
 * Get fixtures for a specific tournament
 * @param {number} tournamentId - Tournament ID
 * @returns {Cypress.Chainable<Array>} Array of fixtures
 */
Cypress.Commands.add('getFixtures', (tournamentId) => {
  return cy.api({
    method: 'GET',
    url: `${Cypress.env('apiBaseUrl')}/sports/fixtures`,
    qs: {
      tournamentId: tournamentId,
      type: 'pre_match',
      language: Cypress.env('defaultLanguage')
    },
    failOnStatusCode: false
  }).then((response) => {
    expect(response.status).to.eq(200);
    expect(response.body).to.be.an('array');
    expect(response.body.length).to.be.greaterThan(0);
    return response.body;
  });
});

/**
 * Get fixtures for a specific sport
 * @param {number} sportId - Sport ID
 * @returns {Cypress.Chainable<Array>} Array of fixtures
 */
Cypress.Commands.add('getSportFixtures', (sportId) => {
  return cy.api({
    method: 'GET',
    url: `${Cypress.env('apiBaseUrl')}/sports/sports-fixtures`,
    qs: {
      sportId: sportId,
      type: 'pre_match',
      language: Cypress.env('defaultLanguage')
    },
    failOnStatusCode: false
  }).then((response) => {
    expect(response.status).to.eq(200);
    expect(response.body).to.be.an('array');
    expect(response.body.length).to.be.greaterThan(0);
    return response.body;
  });
});

/**
 * Get odds for a specific fixture and market
 * @param {Object} params - Parameters
 * @param {number} params.fixtureId - Fixture ID
 * @param {string} params.marketType - Market type
 * @param {number} params.sportId - Sport ID
 * @returns {Cypress.Chainable<Object>} Odds data
 */
Cypress.Commands.add('getOdds', ({ fixtureId, marketType, sportId, tournamentId }) => {
  return cy.api({
    method: 'GET',
    url: `${Cypress.env('apiBaseUrl')}/sports/odds`,
    qs: {
      fixtureId: fixtureId,
      sportId: sportId,
      tournamentId: tournamentId
    },
    failOnStatusCode: false
  }).then((response) => {
    expect(response.status).to.eq(200);
    expect(response.body).to.be.an('object');

    // Find the market matching the requested type
    let marketData = response.body;
    if (response.body.markets) {
      const market = response.body.markets.find(m => m.type === marketType);
      if (market) {
        marketData = market;
      }
    }

    return marketData;
  });
});

/**
 * Place a simple bet
 * @param {Object} betData - Bet data
 * @param {string} betData.token - Authentication token
 * @param {number|string} betData.fixtureId - Fixture ID
 * @param {string} betData.betId - Bet ID from odds response
 * @param {number|string} betData.sportId - Sport ID
 * @param {number|string} betData.tournamentId - Tournament ID
 * @param {number} betData.stake - Stake amount
 * @param {number} betData.odds - Odds value
 * @returns {Cypress.Chainable<Object>} Bet response
 */
Cypress.Commands.add('placeBet', (betData) => {
  const requestBody = {
    user: {
      userKey: Cypress.env('userKey'),
      id: Cypress.env('userId')
    },
    betInfo: {
      amount: String(betData.stake),
      betId: [
        {
          betId: String(betData.betId || '0'),
          fixtureId: String(betData.fixtureId),
          odd: String(betData.odds),
          sportId: String(betData.sportId || '1'),
          tournamentId: String(betData.tournamentId || '101')
        }
      ],
      source: 'web'
    }
  };

  return cy.api({
    method: 'POST',
    url: `${Cypress.env('apiBaseUrl')}/place-bet`,
    headers: {
      'token': betData.token,
      'accept-language': Cypress.env('defaultLanguage'),
      'country-code': Cypress.env('defaultCountryCode')
    },
    body: requestBody,
    failOnStatusCode: false
  }).then((response) => {
    return response;
  });
});

/**
 * Add bet to combo
 * @param {Object} params - Parameters
 * @param {number} params.fixtureId - Fixture ID
 * @param {string} params.marketType - Market type
 * @param {number} params.odds - Odds value
 * @param {Array} params.existingBets - Existing bets in combo
 * @returns {Cypress.Chainable<Object>} Updated combo
 */
Cypress.Commands.add('addBetToCombo', ({ fixtureId, marketType, selection, odds, existingBets = [] }) => {
  const requestBody = {
    fixtureId: fixtureId,
    marketType: marketType,
    selection: selection || 'Home',
    odds: odds,
    bets: existingBets
  };

  return cy.api({
    method: 'POST',
    url: `${Cypress.env('apiBaseUrl')}/add-bet-to-combo`,
    body: requestBody,
    failOnStatusCode: false
  }).then((response) => {
    expect(response.status).to.eq(200);
    return response.body;
  });
});

/**
 * Get combo odds
 * @param {Array} bets - Array of bets
 * @returns {Cypress.Chainable<Object>} Combo odds data
 */
Cypress.Commands.add('getComboOdds', (bets) => {
  const requestBody = {
    bets: bets
  };

  return cy.api({
    method: 'POST',
    url: `${Cypress.env('apiBaseUrl')}/get-combo-odds`,
    body: requestBody,
    failOnStatusCode: false
  }).then((response) => {
    expect(response.status).to.eq(200);
    return response.body;
  });
});

/**
 * Place combo bet
 * @param {Object} params - Parameters
 * @param {string} params.token - Authentication token
 * @param {Array} params.bets - Array of bets
 * @param {number} params.stake - Stake amount
 * @returns {Cypress.Chainable<Object>} Combo bet response
 */
Cypress.Commands.add('placeComboBet', ({ token, bets, stake }) => {
  const requestBody = {
    userId: Cypress.env('userId'),
    userKey: Cypress.env('userKey'),
    bets: bets,
    amount: stake
  };

  return cy.api({
    method: 'POST',
    url: `${Cypress.env('apiBaseUrl')}/place-combo-bet`,
    headers: {
      'token': token,
      'accept-language': Cypress.env('defaultLanguage'),
      'country-code': Cypress.env('defaultCountryCode')
    },
    body: requestBody,
    failOnStatusCode: false
  }).then((response) => {
    return response;
  });
});

/**
 * Calculate expected winnings
 * @param {number} stake - Stake amount
 * @param {number} odds - Odds value
 * @returns {number} Expected winnings
 */
Cypress.Commands.add('calculateWinnings', (stake, odds) => {
  return stake * odds;
});

/**
 * Validate odds calculation with tolerance
 * @param {number} actual - Actual odds
 * @param {number} expected - Expected odds
 * @param {number} tolerance - Tolerance (default from env)
 */
Cypress.Commands.add('validateOddsWithTolerance', (actual, expected, tolerance = null) => {
  const tol = tolerance || Cypress.env('oddsCalculationTolerance');
  const difference = Math.abs(actual - expected);
  expect(difference).to.be.lessThan(tol,
    `Expected odds ${expected} but got ${actual} (difference: ${difference}, tolerance: ${tol})`);
});
