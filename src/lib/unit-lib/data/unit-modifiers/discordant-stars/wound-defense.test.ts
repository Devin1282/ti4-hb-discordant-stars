import { CombatAttrs, CombatRoll } from "ti4-ttpg-ts";
import { placeGameObjects, SELF, OPPONENT } from "./abstract.test";
import { WoundDefense } from "./wound-defense";
import { MockGameObject } from "ttpg-mock";

beforeEach(() => {
  TI4.unitModifierRegistry.load("discordant-stars", [WoundDefense]);
});

const WOUND_TOKEN_NSID = "token.system:discordant-stars/wound-token";

it("default (no wound token in system)", () => {
  placeGameObjects({
    selfUnits: new Map([["dreadnought", 1]]),
  });

  const combatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual([]);
});

it("does not apply to attacker", () => {
  placeGameObjects({
    selfUnits: new Map([["dreadnought", 1]]),
  });

  const combatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: SELF,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual([]);
});

it("does not apply to non-spaceCombat roll types", () => {
  placeGameObjects({
    selfUnits: new Map([["dreadnought", 1]]),
  });

  const combatRoll = CombatRoll.createCooked({
    rollType: "groundCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual([]);
});
it("applies with wound token attachment (defender)", () => {
  const combatRoll = {
    getRollType: () => "spaceCombat",
    getActivatingPlayerSlot: () => OPPONENT,
    self: { playerSlot: SELF },
    system: {
      getAttachments: () => [
        { getNsidName: () => "wound-token" },
      ],
    },
  } as unknown as CombatRoll;
  expect(WoundDefense.applies(combatRoll)).toBe(true);
});

it("does not apply to attacker when wound token attachment present", () => {
  const combatRoll = {
    getRollType: () => "spaceCombat",
    getActivatingPlayerSlot: () => SELF,
    self: { playerSlot: SELF },
    system: {
      getAttachments: () => [
        { getNsidName: () => "wound-token" },
      ],
    },
  } as unknown as CombatRoll;
  expect(WoundDefense.applies(combatRoll)).toBe(false);
});

it("applies false when system is undefined", () => {
  const combatRoll = {
    getRollType: () => "spaceCombat",
    getActivatingPlayerSlot: () => OPPONENT,
    self: { playerSlot: SELF },
  } as unknown as CombatRoll;
  expect(WoundDefense.applies(combatRoll)).toBe(false);
});

it("apply skips units without space combat attrs", () => {
  const combatRoll = {
    self: {
      unitAttrsSet: {
        getAll: () => [{ getSpaceCombat: () => undefined }],
      },
    },
  } as unknown as CombatRoll;
  expect(() => WoundDefense.apply(combatRoll)).not.toThrow();
});

it("apply adds +1 hit to units with space combat", () => {
  const addHit = jest.fn();
  const combatRoll = {
    self: {
      unitAttrsSet: {
        getAll: () => [{ getSpaceCombat: () => ({ addHit }) }],
      },
    },
  } as unknown as CombatRoll;
  WoundDefense.apply(combatRoll);
  expect(addHit).toHaveBeenCalledWith(1);
});