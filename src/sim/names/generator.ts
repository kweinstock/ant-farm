// Names are cosmetic and must never influence the simulation. In particular
// nothing here may draw from the sim's RNG stream (state.rngSeed): taking a
// number from it would shift every later roll and change the whole run that
// params.ts was tuned against. The given name is therefore a pure hash of the
// ant's id — same id, same name, in every run and on every replay.
//
// Surnames come from three places, all derived from the colony's nameSeed
// (state.ts) and the ant's id, never from the sim RNG:
//   - founders: a seeded shuffle of SURNAMES, so each seed has its own queen
//     name and its own twenty distinct founder lines
//   - lineage: a fixed share (QUEEN_LINEAGE_SHARE) of newborns carry the
//     queen's founding surname, so her line is the biggest but never a majority
//   - inheritance: otherwise the oldest vacant surname in the queue (see
//     state.ts / index.ts), and when nothing is vacant a fresh one hashed from
//     the new ant's id
import { GIVEN_NAMES, SURNAMES } from "./wordlists";
import { AntId } from "../ants/ant";
import { SurnameVacancy } from "../state";

export const SURNAME_QUEUE_CAP = 50;
export const HEIRS_CAP = 200;
// Fraction of newborns that take the founding queen's surname. Well under half;
// inherited names from dead queen-line ants add a little on top of this.
export const QUEEN_LINEAGE_SHARE = 0.2;

function hashId(id: string): number {
    let hash = 0x811c9dc5;
    for (let i = 0; i < id.length; i++) {
        hash ^= id.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
}

// FNV alone clusters for ids that differ only in their last characters, so the
// seeded picks below finish with murmur3's avalanche step to spread evenly.
function mixedHash(key: string): number {
    let h = hashId(key);
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h >>> 0;
}

export function givenNameFor(antId: string): string {
    return GIVEN_NAMES[hashId(antId) % GIVEN_NAMES.length];
}

// Founder `index` (0 = the queen) for a colony. Sorting the list by a seeded
// hash gives a permutation, so the first N founders never repeat a surname.
export function founderSurname(nameSeed: number, index: number): string {
    const order = SURNAMES.map((name, i) => ({ name, key: mixedHash(`${nameSeed}:founder:${i}`) }));
    order.sort((a, b) => a.key - b.key || (a.name < b.name ? -1 : 1));
    return order[index % order.length].name;
}

// A surname for an ant with no vacancy to inherit: hashed from the seed and id.
function freshSurname(nameSeed: number, antId: string): string {
    return SURNAMES[mixedHash(`${nameSeed}:fresh:${antId}`) % SURNAMES.length];
}

function lineageRoll(nameSeed: number, antId: string): number {
    return mixedHash(`${nameSeed}:lineage:${antId}`) / 0x100000000;
}

export function fullName(given: string, surname: string): string {
    return `${given} ${surname}`;
}

export function surnameOf(name: string): string {
    const space = name.lastIndexOf(" ");
    return space === -1 ? name : name.slice(space + 1);
}

export function queueSurname(queue: SurnameVacancy[], deadId: AntId, name: string): SurnameVacancy[] {
    const next = [...queue, { deadId, surname: surnameOf(name) }];
    return next.length > SURNAME_QUEUE_CAP ? next.slice(next.length - SURNAME_QUEUE_CAP) : next;
}

export function claimSurname(queue: SurnameVacancy[], heirs: Record<AntId, AntId>, newId: AntId, nameSeed: number): { surname: string; queue: SurnameVacancy[]; heirs: Record<AntId, AntId> } {
    // The queen's line: no vacancy is used up and no heir is recorded.
    if (lineageRoll(nameSeed, newId) < QUEEN_LINEAGE_SHARE) {
        return { surname: founderSurname(nameSeed, 0), queue, heirs };
    }
    if (queue.length === 0) {
        return { surname: freshSurname(nameSeed, newId), queue, heirs };
    }
    const [oldest, ...rest] = queue;
    const nextHeirs = { ...heirs, [oldest.deadId]: newId };
    const keys = Object.keys(nextHeirs);
    for (let i = 0; i < keys.length - HEIRS_CAP; i++) delete nextHeirs[keys[i]];
    return { surname: oldest.surname, queue: rest, heirs: nextHeirs };
}