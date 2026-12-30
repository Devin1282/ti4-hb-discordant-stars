import { CombatAttrs, CombatRoll, UnitAttrs } from "ti4-ttpg-ts";
import { placeGameObjects, SELF, OPPONENT } from "./abstract.test";
import { Vox } from "./vox";

beforeEach(() => {
  TI4.unitModifierRegistry.load("discordant-stars", [Vox]);
});

const VOX_NSID = "unit:discordant-stars/vox";

it("registry", () => {
  expect(TI4.unitModifierRegistry.getByNsid(VOX_NSID)?.getName()).toBe("Vox");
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

it("modifier (ground combat - wrong roll type)", () => {
  placeGameObjects({
    self: [VOX_NSID],
    selfUnits: new Map([["flagship", 1]]),
  });
  const combatRoll = CombatRoll.createCooked({
    rollType: "groundCombat",
    hex: "<0,0,0>",
    planetName: "Jord",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });
  expect(combatRoll.getUnitModifierNames()).toEqual([]);
});

it("modifier (system with no planet traits matching - 0 extra dice)", () => {
  // Tile 18 is Mecatol Rex (no planet trait)
  placeGameObjects({
    systemNsid: "tile.system:base/18",
    self: [VOX_NSID],
    selfUnits: new Map([["flagship", 1]]),
  });

  const combatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual(["Vox"]);

  const flagshipAttrs: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("flagship");
  const spaceCombat: CombatAttrs = flagshipAttrs.getSpaceCombatOrThrow();
  expect(spaceCombat.getDice()).toBe(2);
});

it("modifier (system with 1 planet trait match - +1 die)", () => {
  // Tile 25 (Quann) has 1 cultural planet
  placeGameObjects({
    systemNsid: "tile.system:base/25",
    self: [VOX_NSID],
    selfUnits: new Map([["flagship", 1]]),
  });

  const combatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual(["Vox"]);

  const flagshipAttrs: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("flagship");
  const spaceCombat: CombatAttrs = flagshipAttrs.getSpaceCombatOrThrow();
  expect(spaceCombat.getDice()).toBe(3);
});

it("modifier (system with multiple planets sharing a trait - +2 dice)", () => {
  // Tile 36 (Arnor and Lor) has 2 industrial planets
  placeGameObjects({
    systemNsid: "tile.system:base/36",
    self: [VOX_NSID],
    selfUnits: new Map([["flagship", 1]]),
  });

  const combatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual(["Vox"]);

  const flagshipAttrs: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("flagship");
  const spaceCombat: CombatAttrs = flagshipAttrs.getSpaceCombatOrThrow();
  expect(spaceCombat.getDice()).toBe(4);
});
it("applies false without flagship", () => {
  const combatRoll = {
    getRollType: () => "spaceCombat",
    self: { unitAttrsSet: { get: () => undefined } },
  } as unknown as CombatRoll;
  expect(Vox.applies(combatRoll)).toBe(false);
});

it("apply without flagship (early return)", () => {
  const combatRoll = {
    self: { unitAttrsSet: { get: () => undefined } },
  } as unknown as CombatRoll;
  expect(() => Vox.apply(combatRoll)).not.toThrow();
});

it("apply without system (no planets)", () => {
  const addDice = jest.fn();
  const combatRoll = {
    self: {
      unitAttrsSet: {
        get: () => ({ getSpaceCombat: () => ({ addDice }) }),
      },
    },
    system: undefined,
  } as unknown as CombatRoll;
  Vox.apply(combatRoll);
  expect(addDice).toHaveBeenCalledWith(0);
});

it("apply with planets of differing traits (max frequency 1)", () => {
  const addDice = jest.fn();
  const combatRoll = {
    self: {
      unitAttrsSet: {
        get: () => ({ getSpaceCombat: () => ({ addDice }) }),
      },
    },
    system: {
      getPlanets: () => [
        { getTraits: () => ["cultural"] },
        { getTraits: () => ["industrial"] },
      ],
    },
  } as unknown as CombatRoll;
  Vox.apply(combatRoll);
  expect(addDice).toHaveBeenCalledWith(1);
});

it("apply guard (flagship without space combat)", () => {
  const combatRoll = {
    self: {
      unitAttrsSet: {
        get: () => ({ getSpaceCombat: () => undefined }),
      },
    },
    system: { getPlanets: () => [] },
  } as unknown as CombatRoll;
  expect(() => Vox.apply(combatRoll)).not.toThrow();
});