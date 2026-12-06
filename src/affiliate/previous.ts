/**
 * The previous sealed sales file (opdracht 05, final review): the transaction register, the month snapshots and the
 * "last success" day per network travel inside it from run to run. Three situations are different and never mixed up:
 * - `geen`: there is no file (the first run): start empty.
 * - `leesbaar`: the file opened with the key: continue from it.
 * - `onleesbaar`: the file EXISTS but cannot be opened (another key, damage): the run must write nothing and leave the old
 *   file where it is. Starting empty here would silently replace the whole history, including the original month closings.
 */
import { existsSync, readFileSync } from 'node:fs';
import { unseal, type Sealed } from '../marketing/seal';
import type { NetworkState, Transaction } from './transactions';

export type Previous = {
  staat: 'geen' | 'leesbaar' | 'onleesbaar';
  register: Transaction[];
  snapshots: unknown;
  vanaf: string | null;
  netwerken: Record<string, NetworkState> | null;
  laatsteSucces: Record<string, string>;
};

const none: Previous = { staat: 'geen', register: [], snapshots: undefined, vanaf: null, netwerken: null, laatsteSucces: {} };

export function readPrevious(file: string | undefined, passphrase: string): Previous {
  if (!file || !existsSync(file)) return none;
  try {
    const body = unseal(JSON.parse(readFileSync(file, 'utf8')) as Sealed, passphrase) as {
      affiliate?: { register?: Transaction[]; vanaf?: string; netwerken?: Record<string, NetworkState>; laatsteSucces?: Record<string, string> };
      snapshots?: unknown;
    };
    return {
      staat: 'leesbaar',
      register: body.affiliate?.register ?? [],
      snapshots: body.snapshots,
      vanaf: body.affiliate?.vanaf ?? null,
      netwerken: body.affiliate?.netwerken ?? null,
      laatsteSucces: body.affiliate?.laatsteSucces ?? {},
    };
  } catch {
    return { ...none, staat: 'onleesbaar' };
  }
}
