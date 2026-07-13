import { describe, it, expect, vi } from 'vitest';
import {
  enrichProfiles,
  type ProfilesStore,
  type CompanyFacts,
} from '../src/crawler/profiles';
import type { ProfileRow } from '../src/db/queries';

function storeWith(missing: { symbol: string }[]) {
  const upserted: ProfileRow[] = [];
  const store: ProfilesStore = {
    listMissingProfiles: async () => missing,
    upsertProfiles: async (rows) => { upserted.push(...rows); },
  };
  return { store, upserted };
}

const factsOk = async (symbol: string): Promise<CompanyFacts | null> => ({
  symbol, sector: 'Technology', industry: 'Semiconductors',
});

describe('enrichProfiles', () => {
  it('enriches missing symbols with translated fields and upserts', async () => {
    const { store, upserted } = storeWith([{ symbol: 'NVDA' }]);
    const summary = await enrichProfiles({
      store, facts: factsOk as never, now: () => new Date('2026-07-13T00:00:00Z'),
    });
    expect(summary).toEqual({ missing: 1, attempted: 1, succeeded: 1, failed: 0 });
    expect(upserted).toEqual([
      { symbol: 'NVDA', sector: '科技', industry: '半導體', updated_at: '2026-07-13T00:00:00.000Z' },
    ]);
  });

  it('does nothing when nothing is missing', async () => {
    const { store, upserted } = storeWith([]);
    const facts = vi.fn(factsOk);
    const summary = await enrichProfiles({ store, facts: facts as never });
    expect(summary).toEqual({ missing: 0, attempted: 0, succeeded: 0, failed: 0 });
    expect(upserted).toHaveLength(0);
    expect(facts).not.toHaveBeenCalled();
  });

  it('caps work at maxProfiles', async () => {
    const { store } = storeWith(['A', 'B', 'C'].map((s) => ({ symbol: s })));
    const facts = vi.fn(factsOk);
    const summary = await enrichProfiles({ store, facts: facts as never, maxProfiles: 2 });
    expect(summary).toEqual({ missing: 3, attempted: 2, succeeded: 2, failed: 0 });
    expect(facts).toHaveBeenCalledTimes(2);
  });

  it('keeps unknown industries as raw English and fills missing fields with empty string', async () => {
    const { store, upserted } = storeWith([{ symbol: 'ODD' }]);
    const facts = async (symbol: string): Promise<CompanyFacts | null> => ({
      symbol, industry: 'Underwater Basket Weaving',
    });
    await enrichProfiles({ store, facts: facts as never });
    expect(upserted[0].sector).toBe('');
    expect(upserted[0].industry).toBe('Underwater Basket Weaving');
  });

  it('isolates failures (facts null / facts throws) and skips their upsert', async () => {
    const { store, upserted } = storeWith(
      ['NOFACTS', 'THROWS', 'GOOD'].map((s) => ({ symbol: s })),
    );
    const facts = async (symbol: string): Promise<CompanyFacts | null> => {
      if (symbol === 'NOFACTS') return null;
      if (symbol === 'THROWS') throw new Error('network');
      return { symbol, sector: 'Technology' };
    };
    const summary = await enrichProfiles({ store, facts: facts as never });
    expect(summary).toEqual({ missing: 3, attempted: 3, succeeded: 1, failed: 2 });
    expect(upserted.map((r) => r.symbol)).toEqual(['GOOD']);
  });
});
