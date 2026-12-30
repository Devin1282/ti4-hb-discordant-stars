import { OPPONENT, placeGameObjects, SELF } from "./abstract.test";
import { CombatAttrs, CombatRoll, UnitAttrs } from "ti4-ttpg-ts";
import { RuleOfTwo } from "./rule-of-two";

beforeEach(() => {
  TI4.unitModifierRegistry.load("discordant-stars", [RuleOfTwo]);
});

it("registry", () => {
  const nsid = "faction-ability:discordant-stars/rule-of-two";
  expect(TI4.unitModifierRegistry.getByNsid(nsid)?.getName()).toBe(
    "Rule of Two"
  );
});

it("default", () => {
  placeGameObjects({});
  const combatRoll: CombatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    planetName: "Jord",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });
  expect(combatRoll.getUnitModifierNames()).toEqual([]);

  const fighter: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("fighter");
  const spaceCombat: CombatAttrs = fighter.getSpaceCombatOrThrow();
  expect(spaceCombat.getHit()).toBe(9);
});

it("modifier - 2 of same ship", () => {
  placeGameObjects({
    self: ["faction-ability:discordant-stars/rule-of-two"],
    selfUnits: new Map([["cruiser", 2]]),
  });
  const combatRoll: CombatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    planetName: "Jord",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual(["Rule of Two"]);

  const cruiser: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("cruiser");
  const spaceCombat: CombatAttrs = cruiser.getSpaceCombatOrThrow();
  expect(spaceCombat.getHit()).toBe(5);
});

it("modifier - 2 ships of different types (no bonus)", () => {
  placeGameObjects({
    self: ["faction-ability:discordant-stars/rule-of-two"],
    selfUnits: new Map([
      ["cruiser", 1],
      ["destroyer", 1],
    ]),
  });
  const combatRoll: CombatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    planetName: "Jord",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });
  expect(combatRoll.getUnitModifierNames()).toEqual(["Rule of Two"]);

  const cruiser: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("cruiser");
  expect(cruiser.getSpaceCombatOrThrow().getHit()).toBe(7);
  const destroyer: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("destroyer");
  expect(destroyer.getSpaceCombatOrThrow().getHit()).toBe(9);
});

it("modifier - fighters only (no bonus)", () => {
  placeGameObjects({
    self: ["faction-ability:discordant-stars/rule-of-two"],
    selfUnits: new Map([["fighter", 2]]),
  });
  const combatRoll: CombatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    planetName: "Jord",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });
  expect(combatRoll.getUnitModifierNames()).toEqual(["Rule of Two"]);

  const fighter: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("fighter");
  expect(fighter.getSpaceCombatOrThrow().getHit()).toBe(9);
});

it("apply guard (unit type cannot be determined)", () => {
  const getCount = jest.fn();
  const combatRoll = {
    self: {
      unitAttrsSet: { getAll: () => [{ getUnit: () => undefined }] },
      getCount,
    },
  } as unknown as CombatRoll;
  RuleOfTwo.apply(combatRoll);
  expect(getCount).not.toHaveBeenCalled();
});

it("apply guard (duplicate unit type entries)", () => {
  const cruiserAttrs = {
    getUnit: () => "cruiser",
    getSpaceCombat: () => undefined,
  };
  const combatRoll = {
    self: {
      unitAttrsSet: { getAll: () => [cruiserAttrs, cruiserAttrs] },
      getCount: () => 1,
    },
  } as unknown as CombatRoll;
  RuleOfTwo.apply(combatRoll);
});