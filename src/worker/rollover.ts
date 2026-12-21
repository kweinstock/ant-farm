// When a colony dies out (no ants left, queen included) the Durable Object
// founds a new one so the farm keeps cycling. Helpers for that, kept free of
// Durable Object APIs so they can be tested directly.
//
// Neither value below comes from the sim's RNG stream: they are chosen once,
// at the moment a colony is founded, and then live in the colony's own state.
import type { ColonyState } from "../sim";

// A colony is extinct once no ant of any caste is left. Brood alone can't
// recover: nothing is left to nurse it.
export function isExtinct(state: ColonyState): boolean {
    return state.ants.size === 0;
}

// A fresh sim seed for each colony. Never 0, which some PRNGs treat as degenerate.
export function newColonySeed(): number {
    return crypto.getRandomValues(new Uint32Array(1))[0] || 1;
}

// An opaque id for "this colony", sent to viewers in Hello so their browser can
// tell a new colony from the one they last saw. Random and unrelated to the
// seed, so it cannot be used to recover it.
export function newColonyEpoch(): string {
    return crypto.randomUUID();
}
