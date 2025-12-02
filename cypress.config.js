const { defineConfig } = require('cypress');

module.exports = defineConfig({
  e2e: {
    baseUrl: 'https://v46fnhvrjvtlrsmnismnwhdh5y0lckdl.lambda-url.us-east-1.on.aws',
    setupNodeEvents(on, config) {
      require('cypress-mochawesome-reporter/plugin')(on);
    },
    specPattern: 'cypress/e2e/**/*.cy.{js,jsx,ts,tsx}',
    supportFile: 'cypress/support/e2e.js',
    env: {
      apiBaseUrl: 'https://v46fnhvrjvtlrsmnismnwhdh5y0lckdl.lambda-url.us-east-1.on.aws',
      userKey: 'test_user_key',
      userId: 'test_user_id',
      defaultLanguage: 'en',
      defaultCountryCode: 'US',
      requestTimeout: 10000,
      oddsCalculationTolerance: 0.01
    },
    reporter: 'cypress-mochawesome-reporter',
    reporterOptions: {
      reportDir: 'cypress/reports',
      overwrite: true,
      html: true,
      json: true,
      charts: true,
      reportPageTitle: 'ChatBet API Test Report',
      reportFilename: 'index',
      embeddedScreenshots: true,
      inlineAssets: true,
      saveAllAttempts: false,
      code: true,
      autoOpen: false
    },
    video: false,
    screenshotOnRunFailure: true,
    trashAssetsBeforeRuns: true,
    defaultCommandTimeout: 10000,
    requestTimeout: 10000,
    responseTimeout: 10000
  },
});
