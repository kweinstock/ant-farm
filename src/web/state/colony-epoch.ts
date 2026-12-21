// Which colony this browser last saw. The server sends an opaque colonyEpoch in
// Hello; it changes when a colony dies out and a new one is founded. Comparing it
// with the one remembered here tells a returning visitor (or one watching live)
// that the colony they knew is gone, so their pins can be cleared and they can be
// told. Client-only, like pins: one localStorage key.
export const EPOCH_KEY = "antfarm.colony";

export type EpochStorage = {
    getItem: (key: string) => string | null;
    setItem: (key: string, value: string) => void;
};

// "first":   nothing remembered and nothing pinned: a new visitor, nothing to tell them.
// "same":    the colony they last saw.
// "changed": a different colony. Also what a visitor with pins but no remembered
//            colony gets (they pinned before epochs existed, so those ants are gone).
export type EpochVerdict = "first" | "same" | "changed";

export function noteColony(storage: EpochStorage | undefined, epoch: string, hasPins: boolean): EpochVerdict {
    let remembered: string | null = null;
    try {
        remembered = storage?.getItem(EPOCH_KEY) ?? null;
    } catch {
        // Blocked storage: treat as a first visit.
    }
    try {
        if (remembered !== epoch) storage?.setItem(EPOCH_KEY, epoch);
    } catch {
        // Not worth surfacing.
    }
    if (remembered === epoch) return "same";
    if (remembered === null) return hasPins ? "changed" : "first";
    return "changed";
}

export function browserEpochStorage(): EpochStorage | undefined {
    try {
        return typeof localStorage === "undefined" ? undefined : localStorage;
    } catch {
        return undefined;
    }
}
