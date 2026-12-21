import { describe, it, expect } from "vitest";
import { createInitialState } from "../../src/sim/state";
import { step } from "../../src/sim";
import { isExtinct, newColonySeed, newColonyEpoch } from "../../src/worker/rollover";
import { EPOCH_KEY, noteColony, type EpochStorage } from "../../src/web/state/colony-epoch";
import { createPinStore, PINS_KEY } from "../../src/web/state/pins";

function memoryStorage(initial: Record<string, string> = {}): EpochStorage & { data: Record<string, string> } {
    const data = { ...initial };
    return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
}

describe("colony rollover: extinction", () => {
    it("a colony is extinct only when no ant of any caste is left", () => {
        const state = createInitialState(7);
        expect(isExtinct(state)).toBe(false);
        const noWorkers = new Map([...state.ants].filter(([id]) => id === state.queenId));
        expect(isExtinct({ ...state, ants: noWorkers })).toBe(false);
        expect(isExtinct({ ...state, ants: new Map() })).toBe(true);
    });

    it("stepping an empty colony doesn't throw and it stays extinct", () => {
        let state = { ...createInitialState(7), ants: new Map() };
        for (let i = 0; i < 50; i++) state = step(state, 1).state;
        expect(isExtinct(state)).toBe(true);
    });

    it("each new colony gets its own seed and an opaque epoch", () => {
        const seeds = new Set(Array.from({ length: 50 }, () => newColonySeed()));
        expect(seeds.size).toBeGreaterThan(45);
        for (const seed of seeds) {
            expect(Number.isInteger(seed)).toBe(true);
            expect(seed).toBeGreaterThan(0);
            expect(seed).toBeLessThanOrEqual(0xffffffff);
        }
        const epoch = newColonyEpoch();
        expect(epoch).not.toBe(newColonyEpoch());
        for (const seed of seeds) expect(epoch).not.toContain(String(seed));
    });

    it("two new colonies from different seeds have different queens' names", () => {
        const names = new Set(Array.from({ length: 20 }, (_, i) => createInitialState(newColonySeed() + i).ants.get("queen-ant-1")!.name));
        expect(names.size).toBeGreaterThan(10);
    });
});

describe("colony rollover: what the browser remembers", () => {
    it("a new visitor with no pins is just remembered, with nothing to announce", () => {
        const storage = memoryStorage();
        expect(noteColony(storage, "A", false)).toBe("first");
        expect(storage.data[EPOCH_KEY]).toBe("A");
    });

    it("the same colony again is not news", () => {
        expect(noteColony(memoryStorage({ [EPOCH_KEY]: "A" }), "A", true)).toBe("same");
    });

    it("a different colony is announced and remembered", () => {
        const storage = memoryStorage({ [EPOCH_KEY]: "A" });
        expect(noteColony(storage, "B", false)).toBe("changed");
        expect(storage.data[EPOCH_KEY]).toBe("B");
        expect(noteColony(storage, "B", false)).toBe("same");
    });

    it("pins from before epochs existed count as belonging to a colony that's gone", () => {
        expect(noteColony(memoryStorage(), "A", true)).toBe("changed");
    });

    it("blocked storage doesn't throw", () => {
        const broken: EpochStorage = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
        expect(noteColony(broken, "A", false)).toBe("first");
        expect(noteColony(undefined, "A", false)).toBe("first");
    });

    it("clearing pins empties them, saves that, and reports how many there were", () => {
        const storage = memoryStorage({ [PINS_KEY]: JSON.stringify(["ant-2", "ant-3"]) });
        const pins = createPinStore(storage);
        let notified = 0;
        pins.subscribe(() => notified++);
        expect(pins.clear()).toBe(2);
        expect(pins.ids()).toEqual([]);
        expect(JSON.parse(storage.data[PINS_KEY])).toEqual([]);
        expect(notified).toBe(1);
    });
});
