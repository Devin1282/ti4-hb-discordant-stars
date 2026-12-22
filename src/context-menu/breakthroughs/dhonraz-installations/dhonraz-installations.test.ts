import {
  RightClickDhonrazInstallations,
  NSID_DHONRAZ_INSTALLATIONS,
  NSID_CORE_TOKEN,
  ACTION_DHONRAZ_INSTALLATIONS,
} from "./dhonraz-installations";
import {
  placeGameObjects,
  SELF,
  OPPONENT,
  SELF_POS,
} from "../../../lib/unit-lib/data/unit-modifiers/discordant-stars/abstract.test";
import {
  MockCard,
  MockGameWorld,
  MockGameObject,
  MockPlayer,
  MockProcess,
} from "ttpg-mock";
import { Broadcast, OnCardBecameSingletonOrDeck } from "ttpg-darrell";
import { Vector } from "@tabletop-playground/api";

// The home system tile (base/1, Jord) sits at hex <0,0,0> and the adjacent
// tile (base/2) at hex <1,0,-1> (see placeGameObjects defaults).
// TI4 is a global recreated per test (see jest.setup.js), so resolve the hex
// position lazily.
function coreTokenPos(): Vector {
  return TI4.hex.toPosition("<0,0,0>");
}

let rightClickDhonrazInstallations: RightClickDhonrazInstallations;

beforeEach(() => {
  // ttpg-mock clears globalEvents listeners after each test and ttpg-darrell
  // resets its singleton/deck wiring, so rebuild the context menu every test.
  new OnCardBecameSingletonOrDeck().init();
  rightClickDhonrazInstallations = new RightClickDhonrazInstallations();
  rightClickDhonrazInstallations.init();

  // Named players so chat messages are readable and assertable.
  MockGameWorld.__sharedInstance._addPlayer(
    new MockPlayer({ slot: SELF, name: "White" })
  );
  MockGameWorld.__sharedInstance._addPlayer(
    new MockPlayer({ slot: OPPONENT, name: "Red" })
  );
});

afterEach(() => {
  jest.restoreAllMocks();
});

function createBreakthroughCard(): MockCard {
  return MockCard.simple(NSID_DHONRAZ_INSTALLATIONS, { position: SELF_POS });
}

// Each d10 roll consumes one Math.random() call: die value is
// Math.floor(Math.random() * 10) + 1, so (value - 0.5) / 10 lands on value.
function mockDiceRolls(dieResults: Array<number>): void {
  const spy = jest.spyOn(Math, "random");
  for (const dieResult of dieResults) {
    spy.mockReturnValueOnce((dieResult - 0.5) / 10);
  }
}

function createCoreToken(): void {
  MockGameObject.simple(NSID_CORE_TOKEN, { position: coreTokenPos() });
}

function invokeDhonrazInstallations(card: MockCard): void {
  // MockCard does not fire onObjectCreated on its own; trigger it so the
  // OnCardBecameSingletonOrDeck chain wires up the custom action.
  card._triggerOnCreated();
  // ttpg-mock replaces globalThis.process with MockProcess, whose nextTick
  // callbacks only run when flushed; flush synchronously here.
  MockProcess.__sharedInstance.flushTicks();
  card._customActionAsPlayer(
    new MockPlayer({ slot: SELF }),
    ACTION_DHONRAZ_INSTALLATIONS
  );
}

it("no core tokens on the board", () => {
  placeGameObjects({});
  const card = createBreakthroughCard();
  invokeDhonrazInstallations(card);
  expect(Broadcast.lastMessage).toContain("no systems with a Core token");
});

it("Y counts the clicking player's structures (space docks and PDS)", () => {
  placeGameObjects({
    // Carrier is not a structure; only the space docks and PDS count.
    selfUnits: new Map([
      ["space-dock", 2],
      ["pds", 1],
      ["carrier", 1],
    ]),
    // Opponent has units on planets in the adjacent system.
    opponentUnitsAdj: new Map([["infantry", 1]]),
  });
  createCoreToken();
  const card = createBreakthroughCard();
  // Y=3 structures means 3 d10 dice; two of them come up 5+.
  mockDiceRolls([5, 5, 3]);
  invokeDhonrazInstallations(card);

  expect(Broadcast.lastMessage).toContain("Y=3 structures");
  expect(Broadcast.lastMessage).toContain("(dice: 5, 5, 3)");
  // Hits are the dice that came up 5+.
  expect(Broadcast.lastMessage).toContain("2 hits");
  expect(Broadcast.lastMessage).toContain("Red: 2");
});

it("all dice below 5 produce no hits", () => {
  placeGameObjects({
    selfUnits: new Map([["space-dock", 2]]),
    opponentUnitsAdj: new Map([["infantry", 1]]),
  });
  createCoreToken();
  const card = createBreakthroughCard();
  mockDiceRolls([4, 4]);
  invokeDhonrazInstallations(card);

  expect(Broadcast.lastMessage).toContain("Y=2 structures");
  expect(Broadcast.lastMessage).toContain("(dice: 4, 4)");
  expect(Broadcast.lastMessage).toContain("0 hits");
});

it("splits Y hits between players with units on planets in adjacent systems", () => {
  placeGameObjects({
    selfUnits: new Map([["space-dock", 1]]),
    selfUnitsAdj: new Map([["infantry", 1]]),
    opponentUnitsAdj: new Map([["infantry", 1]]),
  });
  createCoreToken();
  const card = createBreakthroughCard();
  // Y=1 structure means one d10; it comes up 7, so there is 1 hit to split.
  mockDiceRolls([7]);
  invokeDhonrazInstallations(card);

  expect(Broadcast.lastMessage).toContain("Y=1 structures");
  // 1 hit split between 2 players: the lowest slot takes the remainder.
  expect(Broadcast.lastMessage).toContain("1 hits");
  expect(Broadcast.lastMessage).toContain("White: 1");
  expect(Broadcast.lastMessage).toContain("Red: 0");
});

it("only counts the clicking player's structures", () => {
  placeGameObjects({
    // Opponent structures do not add to Y.
    opponentUnits: new Map([
      ["space-dock", 3],
      ["pds", 1],
    ]),
    opponentUnitsAdj: new Map([["infantry", 1]]),
  });
  createCoreToken();
  const card = createBreakthroughCard();
  invokeDhonrazInstallations(card);

  expect(Broadcast.lastMessage).toContain("Y=0 structures");
  expect(Broadcast.lastMessage).toContain("0 hits");
});

it("does not bombard the core token's own system", () => {
  placeGameObjects({
    // Units only on planets in the core token's own system; nothing adjacent.
    selfUnits: new Map([
      ["space-dock", 1],
      ["infantry", 2],
    ]),
  });
  createCoreToken();
  const card = createBreakthroughCard();
  const randomSpy = jest.spyOn(Math, "random");
  invokeDhonrazInstallations(card);

  expect(Broadcast.lastMessage).toContain("Y=1 structures");
  // No player has units on planets in the adjacent system, so no hits and no
  // dice are rolled.
  expect(Broadcast.lastMessage).toContain("0 hits");
  expect(randomSpy).not.toHaveBeenCalled();
});