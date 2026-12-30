import { CombatRoll, UnitAttrs } from "ti4-ttpg-ts";
import { MockCard, MockCardHolder, MockGameObject } from "ttpg-mock";
import { OPPONENT, SELF, placeGameObjects } from "./abstract.test";
import { Nemsys, _countSecrets } from "./nemsys";
import { unitAttrs } from "../../../unit-attrs";

beforeEach(() => {
  TI4.unitModifierRegistry.load("discordant-stars", [Nemsys]);
  TI4.unitAttrsRegistry.load("discordant-stars", unitAttrs);
});

const NEMSYS_NSID: string = "unit:discordant-stars/nemsys";
const SECRET_OBJECTIVE_1: string = "card.objective.secret:base/secret-objective-1";
const SECRET_OBJECTIVE_2: string = "card.objective.secret:base/secret-objective-2";
const NON_SECRET_CARD: string = "card.promissory:base/support-for-the-throne";

it("registry", () => {
  expect(TI4.unitModifierRegistry.getByNsid(NEMSYS_NSID)?.getName()).toBe("Nemsys");
  expect(Nemsys.name).toBe("Nemsys");
});

it("default", () => {
  placeGameObjects({
    selfUnits: new Map([["flagship", 1]]),
  });

  const combatRoll: CombatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual([]);

  const flagshipAttrs: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("flagship");
  const spaceCombat = flagshipAttrs.getSpaceCombatOrThrow();
  expect(typeof spaceCombat.getDice()).toBe("number");
});

it("_countSecrets", () => {
  placeGameObjects({
    self: [
      SECRET_OBJECTIVE_1,
      SECRET_OBJECTIVE_2,
    ],
  });
  const count: number = _countSecrets(SELF);
  expect(count).toBe(2);
});

it("modifier (no nemsys card, flagship, secret objective)", () => {
  placeGameObjects({
    self: [SECRET_OBJECTIVE_1],
    selfUnits: new Map([["flagship", 1]]),
  });

  const combatRoll: CombatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual([]);
});

it("modifier (spaceCombat, flagship, 1 secret objective)", () => {
  placeGameObjects({
    self: [NEMSYS_NSID, SECRET_OBJECTIVE_1],
    selfUnits: new Map([["flagship", 1]]),
  });

  const combatRoll: CombatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual(["Nemsys"]);

  const flagshipAttrs: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("flagship");
  const spaceCombat = flagshipAttrs.getSpaceCombatOrThrow();

  expect(spaceCombat.getDice()).toBe(2);
});

it("modifier (spaceCombat, flagship, 2 secret objectives)", () => {
  placeGameObjects({
    self: [NEMSYS_NSID, SECRET_OBJECTIVE_1, SECRET_OBJECTIVE_2],
    selfUnits: new Map([["flagship", 1]]),
  });

  const combatRoll: CombatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual(["Nemsys"]);

  const flagshipAttrs: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("flagship");
  const spaceCombat = flagshipAttrs.getSpaceCombatOrThrow();

  expect(spaceCombat.getDice()).toBe(3);
});

it("modifier (spaceCombat, flagship, mixed self and opponent secret objectives)", () => {
  placeGameObjects({
    self: [NEMSYS_NSID, SECRET_OBJECTIVE_1],
    opponent: [SECRET_OBJECTIVE_2],
    selfUnits: new Map([["flagship", 1]]),
  });

  const combatRoll: CombatRoll = CombatRoll.createCooked({
    rollType: "spaceCombat",
    hex: "<0,0,0>",
    activatingPlayerSlot: OPPONENT,
    rollingPlayerSlot: SELF,
  });

  expect(combatRoll.getUnitModifierNames()).toEqual(["Nemsys"]);

  const flagshipAttrs: UnitAttrs =
    combatRoll.self.unitAttrsSet.getOrThrow("flagship");
  const spaceCombat = flagshipAttrs.getSpaceCombatOrThrow();

  expect(spaceCombat.getDice()).toBe(2);
});
it("_countSecrets (secret objectives in own scoring hand)", () => {
  new MockCardHolder({
    templateMetadata: "card-holder:base/player-scoring",
    owningPlayerSlot: SELF,
    cards: [
      MockCard.simple(SECRET_OBJECTIVE_1),
      MockCard.simple(SECRET_OBJECTIVE_2),
      MockCard.simple(NON_SECRET_CARD),
    ],
  });
  expect(_countSecrets(SELF)).toBe(2);
  expect(_countSecrets(OPPONENT)).toBe(0);
});

it("_countSecrets (secret objectives in opponent scoring hand)", () => {
  new MockCardHolder({
    templateMetadata: "card-holder:base/player-scoring",
    owningPlayerSlot: OPPONENT,
    cards: [MockCard.simple(SECRET_OBJECTIVE_1)],
  });
  expect(_countSecrets(SELF)).toBe(0);
  expect(_countSecrets(OPPONENT)).toBe(1);
});

it("_countSecrets (scoring nsid on non-card-holder object)", () => {
  MockGameObject.simple("card-holder:base/player-scoring", {
    owningPlayerSlot: SELF,
  });
  expect(_countSecrets(SELF)).toBe(0);
});

it("apply guard (no flagship attrs)", () => {
  const combatRoll = {
    self: {
      playerSlot: SELF,
      unitAttrsSet: { get: () => undefined },
    },
  } as unknown as CombatRoll;
  expect(() => Nemsys.apply(combatRoll)).not.toThrow();
});

it("apply guard (flagship without space combat)", () => {
  const combatRoll = {
    self: {
      playerSlot: SELF,
      unitAttrsSet: {
        get: () => ({ getSpaceCombat: () => undefined }),
      },
    },
  } as unknown as CombatRoll;
  expect(() => Nemsys.apply(combatRoll)).not.toThrow();
});

it("apply guard (no secret objectives)", () => {
  placeGameObjects({});
  const addDice = jest.fn();
  const combatRoll = {
    self: {
      playerSlot: SELF,
      unitAttrsSet: {
        get: () => ({ getSpaceCombat: () => ({ addDice }) }),
      },
    },
  } as unknown as CombatRoll;
  Nemsys.apply(combatRoll);
  expect(addDice).not.toHaveBeenCalled();
});