import { describe, it, expect, vi } from 'vitest';
import {
  parseAssetProfile,
  parseSearchQuote,
  fetchCompanyFacts,
  translateSector,
  translateIndustry,
} from '../src/crawler/profiles';

describe('parseAssetProfile', () => {
  it('extracts sector/industry', () => {
    const json = {
      quoteSummary: {
        result: [{ assetProfile: { sector: 'Technology', industry: 'Semiconductors' } }],
      },
    };
    expect(parseAssetProfile('NVDA', json)).toEqual({
      symbol: 'NVDA',
      sector: 'Technology',
      industry: 'Semiconductors',
    });
  });

  it('returns null when profile missing or empty', () => {
    expect(parseAssetProfile('X', {})).toBeNull();
    expect(parseAssetProfile('X', { quoteSummary: { result: [{ assetProfile: {} }] } })).toBeNull();
  });
});

describe('parseSearchQuote', () => {
  it('extracts sector/industry from the matching quote', () => {
    const json = {
      quotes: [
        { symbol: 'OTHER', sector: 'Energy' },
        { symbol: 'NVDA', sector: 'Technology', industry: 'Semiconductors' },
      ],
    };
    expect(parseSearchQuote('NVDA', json)).toEqual({
      symbol: 'NVDA',
      sector: 'Technology',
      industry: 'Semiconductors',
    });
  });

  it('returns null when no quote matches or no facts present', () => {
    expect(parseSearchQuote('NVDA', { quotes: [{ symbol: 'AAPL' }] })).toBeNull();
    expect(parseSearchQuote('NVDA', { quotes: [{ symbol: 'NVDA' }] })).toBeNull();
  });
});

describe('fetchCompanyFacts', () => {
  const summaryJson = {
    quoteSummary: {
      result: [{ assetProfile: { sector: 'Technology', industry: 'Semiconductors' } }],
    },
  };

  it('uses quoteSummary when it succeeds', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify(summaryJson)));
    const facts = await fetchCompanyFacts('NVDA', fetchImpl as never);
    expect(facts?.sector).toBe('Technology');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('falls back to search when quoteSummary is blocked', async () => {
    const fetchImpl = vi.fn(async (url: RequestInfo | URL) => {
      if (String(url).includes('quoteSummary')) return new Response('unauthorized', { status: 401 });
      return new Response(
        JSON.stringify({ quotes: [{ symbol: 'NVDA', industry: 'Semiconductors' }] }),
      );
    });
    const facts = await fetchCompanyFacts('NVDA', fetchImpl as never);
    expect(facts?.industry).toBe('Semiconductors');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('returns null when both endpoints fail', async () => {
    const fetchImpl = vi.fn(async () => new Response('nope', { status: 500 }));
    expect(await fetchCompanyFacts('NVDA', fetchImpl as never)).toBeNull();
  });
});

describe('translateSector', () => {
  it('maps all Yahoo sectors to Chinese', () => {
    expect(translateSector('Technology')).toBe('科技');
    expect(translateSector('Financial Services')).toBe('金融服務');
    expect(translateSector('Consumer Cyclical')).toBe('非必需消費');
  });
  it('returns null for missing input and the raw string for unknown values', () => {
    expect(translateSector(undefined)).toBeNull();
    expect(translateSector('Weird New Sector')).toBe('Weird New Sector');
  });
});

describe('translateIndustry', () => {
  it('maps common industries to Chinese', () => {
    expect(translateIndustry('Semiconductors')).toBe('半導體');
    expect(translateIndustry('Auto Manufacturers')).toBe('汽車製造');
  });
  it('normalizes dash/space variants to the same key', () => {
    expect(translateIndustry('Software—Application')).toBe('應用軟體');
    expect(translateIndustry('Software - Application')).toBe('應用軟體');
    expect(translateIndustry('software-application')).toBe('應用軟體');
  });
  it('returns null for missing input and the raw string for unknown values', () => {
    expect(translateIndustry(undefined)).toBeNull();
    expect(translateIndustry('Underwater Basket Weaving')).toBe('Underwater Basket Weaving');
  });
});
