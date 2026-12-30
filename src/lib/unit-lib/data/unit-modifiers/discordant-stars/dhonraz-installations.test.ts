import {
  CombatRoll,
  PlanetAttachment,
  Planet,
  UnitType,
} from "ti4-ttpg-ts";
import { DhonrazInstallations, NSID_CORE_TOKEN } from "./dhonraz-installations";
import {
  placeGameObjects,
  SELF,
} from "./abstract.test";
import { planetAttachments } from "../../../../system-lib/data/planet-attachment.data";
import { MockGameObject } from "ttpg-mock";
import { refPackageId } from "@tabletop-playground/api";

const NSID_DHONRAZ_INSTALLATIONS: string =
  "card.breakthrough:discordant-stars/dhonraz-installations";

type SyntheticUnit = {
  name: string;
  unit: UnitType;
  spaceCannon: { hit: number };
};

type AddedUnit = {
  unit: SyntheticUnit;
  count: number;
};

beforeEach(() => {
  TI4.unitModifierRegistry.load("discordant-stars", [DhonrazInstallations]);
});

function coreTokenSchema(): { name: string; nsidName: string } {
  const schema = planetAttachments.find(
    (attachment) => attachment.nsidName === "core-token"
  );
  if (schema === undefined) {
    throw new Error("Missing core-token planet attachment schema");
  }
  return schema;
}

/**
 * Place a core token attachment on a planet the way the game does: the token
 * object is created, wrapped in a PlanetAttachment, and added to the planet.
 */
function attachCoreToken(planet: Planet): void {
  const token = MockGameObject.simple(NSID_CORE_TOKEN);
  const attachment = new PlanetAttachment(
    token,
    { source: "discordant-stars", packageId: refPackageId },
    coreTokenSchema()
  );
  expect(planet.addAttachment(attachment)).toBe(true);
}

function mockRoll(params: {
  rollType: string;
  planets?: Array<Planet | undefined>;
  added: AddedUnit[];
}): CombatRoll {
  const roll = {
    getRollType: () => params.rollType,
    system: {
      getPlanets: () => params.planets ?? [],
    },
    self: {
      addSyntheticUnit: (unit: SyntheticUnit, count: number): void => {
        params.added.push({ unit, count });
      },
    },
  } as unknown as CombatRoll;
  return roll;
}

it("registry", () => {
  expect(
    TI4.unitModifierRegistry.getByNsid(NSID_DHONRAZ_INSTALLATIONS)?.getName()
  ).toBe("Dhonraz Installations");
});

it("applies only to space cannon roll types", () => {
  const spaceCannonOffense = {
    getRollType: () => "spaceCannonOffense",
  } as unknown as CombatRoll;
  expect(DhonrazInstallations.applies(spaceCannonOffense)).toBe(true);

  const spaceCannonDefense = {
    getRollType: () => "spaceCannonDefense",
  } as unknown as CombatRoll;
  expect(DhonrazInstallations.applies(spaceCannonDefense)).toBe(true);

  const spaceCombat = {
    getRollType: () => "spaceCombat",
  } as unknown as CombatRoll;
  expect(DhonrazInstallations.applies(spaceCombat)).toBe(false);

  const bombardment = {
    getRollType: () => "bombardment",
  } as unknown as CombatRoll;
  expect(DhonrazInstallations.applies(bombardment)).toBe(false);

  const groundCombat = {
    getRollType: () => "groundCombat",
  } as unknown as CombatRoll;
  expect(DhonrazInstallations.applies(groundCombat)).toBe(false);
});

it("apply adds SPACE CANNON 5 for each planet with a core token", () => {
  const added: AddedUnit[] = [];
  const coreTokenObj = MockGameObject.simple(NSID_CORE_TOKEN);
  const coreTokenAttachment = {
    getObj: () => coreTokenObj,
    getNsidName: () => "core-token",
  };
  const planetWithCoreToken = {
    getName: () => "Quann",
    getAttachments: () => [coreTokenAttachment],
  } as unknown as Planet;
  const planetWithoutCoreToken = {
    getName: () => "Arnor",
    getAttachments: () => [],
  } as unknown as Planet;

  const roll = mockRoll({
    rollType: "spaceCannonDefense",
    planets: [planetWithCoreToken, planetWithoutCoreToken],
    added,
  });
  expect(DhonrazInstallations.applies(roll)).toBe(true);
  DhonrazInstallations.apply(roll);

  expect(added.length).toBe(1);
  expect(added[0]!.count).toBe(1);
  expect(added[0]!.unit.name).toBe("Dhonraz Installations (Quann)");
  expect(added[0]!.unit.unit).toBe("dhonraz-installations-Quann");
  expect(added[0]!.unit.spaceCannon).toEqual({ hit: 5 });
});

it("apply adds nothing when no planet has a core token", () => {
  const added: AddedUnit[] = [];
  const planetWithoutCoreToken = {
    getName: () => "Arnor",
    getAttachments: () => [],
  } as unknown as Planet;

  const roll = mockRoll({
    rollType: "spaceCannonOffense",
    planets: [planetWithoutCoreToken],
    added,
  });
  DhonrazInstallations.apply(roll);

  expect(added.length).toBe(0);
});

it("cooked space cannon roll includes SPACE CANNON 5 for core token planets", () => {
  placeGameObjects({
    self: [NSID_DHONRAZ_INSTALLATIONS],
    selfUnits: new Map([["pds", 1]]),
  });

  // Attach a core token to the first planet of the home system tile.
  const system = TI4.systemRegistry.getByPosition(TI4.hex.toPosition("<0,0,0>"));
  expect(system).toBeDefined();
  const planets = system?.getPlanets() ?? [];
  expect(planets.length).toBeGreaterThan(0);
  const planet = planets[0]!;
  attachCoreToken(planet);

  const combatRoll = CombatRoll.createCooked({
    rollType: "spaceCannonDefense",
    hex: "<0,0,0>",
    planetName: planet.getName(),
    activatingPlayerSlot: SELF,
    rollingPlayerSlot: SELF,
  });
  expect(combatRoll.getUnitModifierNames()).toEqual([
    "Dhonraz Installations",
  ]);
  const syntheticAttrs = combatRoll.self.unitAttrsSet.get(
    `dhonraz-installations-${planet.getName()}`
  );
  expect(syntheticAttrs?.getSpaceCannonOrThrow().getHit()).toBe(5);
});
it("apply without system (no planets)", () => {
  const added: AddedUnit[] = [];
  const roll = {
    getRollType: () => "spaceCannonOffense",
    system: undefined,
    self: {
      addSyntheticUnit: (unit: SyntheticUnit, count: number): void => {
        added.push({ unit, count });
      },
    },
  } as unknown as CombatRoll;
  DhonrazInstallations.apply(roll);
  expect(added.length).toBe(0);
});