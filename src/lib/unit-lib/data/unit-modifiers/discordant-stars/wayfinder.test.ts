import { CombatRoll, UnitAttrs } from "ti4-ttpg-ts";
import { placeGameObjects, SELF, OPPONENT } from "./abstract.test";
import { _countFragmentTokens, Wayfinder } from "./wayfinder";

beforeEach(() => {
  TI4.unitModifierRegistry.load("discordant-stars", [Wayfinder]);
});

const WAYFINDER_NSID = "unit:discordant-stars/wayfinder";

it("registry", () => {
  expect(TI4.unitModifierRegistry.getByNsid(WAYFINDER_NSID)?.getName()).toBe(
    "Wayfinder"
  );
});

it("default (no flagship)", () => {
  placeGameObjects({ selfUnits: new Map([["cruiser", 1]]) });
  const combatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });
  expect(combatRoll.getUnitModifierNames()).toEqual([]);
});

it("modifier (0 fragment tokens)", () => {
  placeGameObjects({
    self: [WAYFINDER_NSID],
    selfUnits: new Map([["flagship", 1]]),
  });
  const combatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual(["Wayfinder"]);

  const flagshipAttrs: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("flagship");
  const spaceCombat = flagshipAttrs.getSpaceCombatOrThrow();
  expect(spaceCombat.getHit()).toBe(7);
});

it("modifier (2 fragment tokens - applies hit bonus to all abilities)", () => {
  placeGameObjects({
    self: [
      WAYFINDER_NSID,
      "token.other:discordant-stars/cultural-fragment-token",
      "token.other:discordant-stars/hazardous-fragment-token",
    ],
    selfUnits: new Map([["flagship", 1]]),
  });

  const combatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual(["Wayfinder"]);

  const flagshipAttrs: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("flagship");

  // Base hit (7) minus bonus (2) equals effective hit threshold (5)
  const spaceCombat = flagshipAttrs.getSpaceCombatOrThrow();
  expect(spaceCombat.getHit()).toBe(5);
});

it("_countFragmentTokens", () => {
  placeGameObjects({
    self: [
      "token.other:discordant-stars/cultural-fragment-token",
      "token.other:discordant-stars/hazardous-fragment-token",
      "token.other:discordant-stars/industrial-fragment-token",
    ],
  });
  const count: number = _countFragmentTokens(SELF);
  expect(count).toBe(3);
});

it("_countFragmentTokens (no tokens)", () => {
  placeGameObjects({
    self: [WAYFINDER_NSID],
  });
  const count: number = _countFragmentTokens(SELF);
  expect(count).toBe(0);
});

it("_countFragmentTokens (opponent tokens)", () => {
  placeGameObjects({
    opponent: [
      "token.other:discordant-stars/cultural-fragment-token",
      "token.other:discordant-stars/hazardous-fragment-token",
    ],
  });
  const count: number = _countFragmentTokens(SELF);
  expect(count).toBe(0);
});
it("apply (all flagship attrs present)", () => {
  const addHit = jest.fn();
  const flagshipAttrs = {
    getBombardment: () => ({ addHit }),
    getAntiFighterBarrage: () => ({ addHit }),
    getSpaceCannon: () => ({ addHit }),
    getSpaceCombat: () => ({ addHit }),
    getGroundCombat: () => ({ addHit }),
  };
  const combatRoll = {
    self: {
      playerSlot: SELF,
      unitAttrsSet: { getOrThrow: () => flagshipAttrs },
    },
  } as unknown as CombatRoll;
  Wayfinder.apply(combatRoll);
  expect(addHit).toHaveBeenCalledTimes(5);
});

it("apply (no flagship combat attrs)", () => {
  const flagshipAttrs = {
    getBombardment: () => undefined,
    getAntiFighterBarrage: () => undefined,
    getSpaceCannon: () => undefined,
    getSpaceCombat: () => undefined,
    getGroundCombat: () => undefined,
  };
  const combatRoll = {
    self: {
      playerSlot: SELF,
      unitAttrsSet: { getOrThrow: () => flagshipAttrs },
    },
  } as unknown as CombatRoll;
  expect(() => Wayfinder.apply(combatRoll)).not.toThrow();
});