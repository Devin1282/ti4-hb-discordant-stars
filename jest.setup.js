const { resetGlobalThisTI4 } = require("ti4-ttpg-ts");

// ttpg-mock clears globalEvents listeners after each test (JestSetup.enableAfterEachResets),
// which breaks the TI4 registries' onObjectCreated/onObjectDestroyed subscriptions.
// Recreate the TI4 global before each test so listeners are re-subscribed.
beforeEach(() => {
  resetGlobalThisTI4();
});