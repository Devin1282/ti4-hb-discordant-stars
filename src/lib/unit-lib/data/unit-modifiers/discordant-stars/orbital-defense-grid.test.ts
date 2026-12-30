import { OrbitalDefenseGrid } from "./orbital-defense-grid";
import { CombatRoll, CombatAttrs, UnitType } from "ti4-ttpg-ts";
import { OPPONENT, placeGameObjects, SELF } from "./abstract.test";

beforeEach(() => {
  TI4.unitModifierRegistry.load("discordant-stars", [OrbitalDefenseGrid]);
});

it("registry", () => {
  const nsid = "card.technology.red:discordant-stars/orbital-defense-grid";
  expect(TI4.unitModifierRegistry.getByNsid(nsid)?.getName()).toBe("Orbital Defense Grid");
});

it("orbital defense grid", () => {
  placeGameObjects({
    self: ["card.technology.red:discordant-stars/orbital-defense-grid"],
    selfUnits: new Map([
      ["infantry", 1],
    ]),
  });
  const combatRoll: CombatRoll = CombatRoll.createCooked({
    rollType: "bombardment",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });
  expect(combatRoll.getUnitModifierNames()).toEqual(["Orbital Defense Grid"]);
  expect(combatRoll.self.getCount("orbital-defense-grid" as UnitType)).toBe(1);
  expect(combatRoll.self.getCount("infantry")).toBe(1);
});
it("apply skips unit types the player already fields (continue branch)", () => {
  const added: Array<{ unit: UnitType; count: number }> = [];
  const combatRoll = {
    self: {
      unitAttrsSet: {
        getAll: () => [{ getUnit: () => "orbital-defense-grid" as UnitType }],
      },
      hasUnit: () => true,
      addSyntheticUnit: (unit: { unit: UnitType }, count: number): void => {
        added.push({ unit: unit.unit, count });
      },
    },
  } as unknown as CombatRoll;
  OrbitalDefenseGrid.apply(combatRoll);
  expect(added.length).toBe(0);
});