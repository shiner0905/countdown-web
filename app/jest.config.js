module.exports = {
  preset: 'jest-expo/ios',
  testMatch: ['<rootDir>/tests/**/*.test.tsx'],
  // src/core 在 app/ 外面，它要用的套件也從 app/node_modules 找
  modulePaths: ['<rootDir>/node_modules'],
  setupFiles: ['./tests/setup.tsx'],
};
