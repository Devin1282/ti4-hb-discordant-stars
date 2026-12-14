import { CombatAttrs, CombatRoll, UnitAttrs } from "ti4-ttpg-ts";
import { OPPONENT, SELF, placeGameObjects } from "./abstract.test";
import { Vassalage } from "./vassalage";

beforeEach(() => {
  TI4.unitModifierRegistry.load("discordant-stars", [Vassalage]);
});

const VASSALAGE_NSID: string = "card.promissory:discordant-stars/vassalage";

it("registry", () => {
  expect(TI4.unitModifierRegistry.getByNsid(VASSALAGE_NSID)?.getName()).toBe(
    "Vassalage"
  );
});

it("default (no promissory card)", () => {
  placeGameObjects({});

  const combatRoll: CombatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual([]);

  const fighter: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("fighter");
  const spaceCombat: CombatAttrs = fighter.getSpaceCombatOrThrow();
  expect(spaceCombat.getHit()).toBe(9);
});

it("modifier (wrong roll type)", () => {
  placeGameObjects({ self: [VASSALAGE_NSID] });

  const combatRoll: CombatRoll = CombatRoll.createCooked({
    rollType: "groundCombat",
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

it("modifier (promissory card)", () => {
  placeGameObjects({ self: [VASSALAGE_NSID] });

  const combatRoll: CombatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual(["Vassalage"]);

  const fighter: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("fighter");
  const spaceCombat: CombatAttrs = fighter.getSpaceCombatOrThrow();
  expect(spaceCombat.getHit()).toBe(8);
});