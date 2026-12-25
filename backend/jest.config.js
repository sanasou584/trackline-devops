module.exports = {
  testEnvironment: "node",

  setupFiles: ["<rootDir>/tests/setup.js"],

  testMatch: ["**/tests/**/*.test.js"],

  clearMocks: true,

  verbose: true,

  collectCoverageFrom: [
    "src/**/*.js",
    "!src/server.js",
    "!src/seed.js"
  ],

  coverageDirectory: "coverage",

  coverageReporters: [
    "text",
    "html",
    "lcov",
    "json-summary"
  ],

  coverageThreshold: {
    global: {
      statements: 90,
      branches: 80,
      functions: 90,
      lines: 90
    }
  }
};