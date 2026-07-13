import { mapPool } from './pipeline';
import type { ProfileRow } from '../db/queries';

export interface CompanyFacts {
  symbol: string;
  sector?: string;
  industry?: string;
}

interface QuoteSummaryJson {
  quoteSummary?: {
    result?: { assetProfile?: { sector?: string; industry?: string } }[];
  };
}

interface SearchJson {
  quotes?: { symbol?: string; sector?: string; industry?: string }[];
}

const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; PowerRangerBot/1.0)' };

export function parseAssetProfile(symbol: string, json: unknown): CompanyFacts | null {
  const p = (json as QuoteSummaryJson).quoteSummary?.result?.[0]?.assetProfile;
  if (!p) return null;
  const facts: CompanyFacts = {
    symbol,
    sector: p.sector || undefined,
    industry: p.industry || undefined,
  };
  if (!facts.sector && !facts.industry) return null;
  return facts;
}

export function parseSearchQuote(symbol: string, json: unknown): CompanyFacts | null {
  const quotes = (json as SearchJson).quotes ?? [];
  const q = quotes.find((it) => it.symbol === symbol);
  if (!q) return null;
  const facts: CompanyFacts = {
    symbol,
    sector: q.sector || undefined,
    industry: q.industry || undefined,
  };
  if (!facts.sector && !facts.industry) return null;
  return facts;
}

/**
 * Sector/industry from Yahoo: quoteSummary/assetProfile first, falling back to
 * the keyless search API when it is blocked (quoteSummary sometimes wants a crumb).
 */
export async function fetchCompanyFacts(
  symbol: string,
  fetchImpl: typeof fetch = fetch,
): Promise<CompanyFacts | null> {
  const s = encodeURIComponent(symbol.toUpperCase());
  try {
    const res = await fetchImpl(
      `https://query2.finance.yahoo.com/v10/finance/quoteSummary/${s}?modules=assetProfile`,
      { headers: UA },
    );
    if (res.ok) {
      const facts = parseAssetProfile(symbol.toUpperCase(), await res.json());
      if (facts) return facts;
    }
  } catch {
    // fall through to search
  }
  try {
    const res = await fetchImpl(
      `https://query1.finance.yahoo.com/v1/finance/search?q=${s}&quotesCount=5&newsCount=0`,
      { headers: UA },
    );
    if (!res.ok) return null;
    return parseSearchQuote(symbol.toUpperCase(), await res.json());
  } catch {
    return null;
  }
}

// Yahoo Finance uses a fixed set of 11 sectors.
const SECTOR_ZH: Record<string, string> = {
  'technology': '科技',
  'communication services': '通訊服務',
  'consumer cyclical': '非必需消費',
  'consumer defensive': '必需消費',
  'energy': '能源',
  'financial services': '金融服務',
  'healthcare': '醫療保健',
  'industrials': '工業',
  'basic materials': '原物料',
  'real estate': '房地產',
  'utilities': '公用事業',
};

// Common Yahoo industries seen among high-volume US names; unknown values fall
// through as the raw English string rather than blocking the row.
const INDUSTRY_ZH: Record<string, string> = {
  'semiconductors': '半導體',
  'semiconductor equipment & materials': '半導體設備與材料',
  'consumer electronics': '消費性電子',
  'computer hardware': '電腦硬體',
  'communication equipment': '通訊設備',
  'electronic components': '電子零組件',
  'software-application': '應用軟體',
  'software-infrastructure': '基礎架構軟體',
  'information technology services': '資訊科技服務',
  'electronic gaming & multimedia': '電子遊戲與多媒體',
  'internet content & information': '網路內容與資訊',
  'internet retail': '網路零售',
  'solar': '太陽能',
  'auto manufacturers': '汽車製造',
  'auto parts': '汽車零件',
  'banks-diversified': '綜合銀行',
  'banks-regional': '區域銀行',
  'capital markets': '資本市場',
  'asset management': '資產管理',
  'credit services': '信貸服務',
  'insurance-diversified': '綜合保險',
  'insurance-life': '人壽保險',
  'insurance-property & casualty': '產物保險',
  'financial data & stock exchanges': '金融數據與交易所',
  'biotechnology': '生物科技',
  'drug manufacturers-general': '製藥',
  'drug manufacturers-specialty & generic': '特殊與學名藥',
  'medical devices': '醫療器材',
  'medical instruments & supplies': '醫療儀器與耗材',
  'medical care facilities': '醫療照護機構',
  'healthcare plans': '健康保險',
  'pharmaceutical retailers': '藥品零售',
  'oil & gas e&p': '油氣探勘與生產',
  'oil & gas integrated': '綜合油氣',
  'oil & gas midstream': '油氣中游',
  'oil & gas equipment & services': '油氣設備與服務',
  'oil & gas refining & marketing': '煉油與行銷',
  'airlines': '航空',
  'aerospace & defense': '航太與國防',
  'railroads': '鐵路',
  'integrated freight & logistics': '綜合貨運與物流',
  'farm & heavy construction machinery': '農業與重型機械',
  'specialty industrial machinery': '特殊工業機械',
  'electrical equipment & parts': '電氣設備與零件',
  'building products & equipment': '建築產品與設備',
  'engineering & construction': '工程營造',
  'discount stores': '折扣商店',
  'specialty retail': '專業零售',
  'apparel retail': '服飾零售',
  'footwear & accessories': '鞋類與配件',
  'restaurants': '餐飲',
  'travel services': '旅遊服務',
  'resorts & casinos': '度假村與賭場',
  'gambling': '博弈',
  'lodging': '旅宿',
  'entertainment': '娛樂',
  'broadcasting': '廣播媒體',
  'advertising agencies': '廣告',
  'telecom services': '電信服務',
  'beverages-non-alcoholic': '非酒精飲料',
  'beverages-brewers': '啤酒釀造',
  'packaged foods': '包裝食品',
  'grocery stores': '食品雜貨',
  'household & personal products': '家用與個人用品',
  'tobacco': '菸草',
  'gold': '黃金',
  'copper': '銅',
  'aluminum': '鋁',
  'steel': '鋼鐵',
  'chemicals': '化工',
  'specialty chemicals': '特用化工',
  'reit-diversified': '多元不動產投資信託',
  'reit-retail': '零售型不動產投資信託',
  'reit-mortgage': '抵押型不動產投資信託',
  'reit-specialty': '特殊型不動產投資信託',
  'reit-hotel & motel': '旅館型不動產投資信託',
  'reit-healthcare facilities': '醫療型不動產投資信託',
  'real estate services': '房地產服務',
  'utilities-regulated electric': '電力公用事業',
  'utilities-regulated water': '自來水公用事業',
  'utilities-regulated gas': '天然氣公用事業',
  'utilities-independent power producers': '獨立發電業者',
  'utilities-diversified': '綜合公用事業',
  'utilities-renewable': '再生能源公用事業',
  'diagnostics & research': '診斷與研究',
  'health information services': '健康資訊服務',
  'uranium': '鈾礦',
  'silver': '白銀',
  'other precious metals & mining': '其他貴金屬與採礦',
  'other industrial metals & mining': '其他工業金屬與採礦',
  'oil & gas drilling': '油氣鑽探',
  'industrial distribution': '工業品經銷',
  'specialty business services': '特殊商業服務',
  'security & protection services': '安全防護服務',
  'packaging & containers': '包裝與容器',
  'mortgage finance': '抵押貸款金融',
  'conglomerates': '綜合企業集團',
  'agricultural inputs': '農業原料',
};

/** Lowercase, unify em/en dashes with '-', trim spaces around '-', collapse spaces. */
function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[—–]/g, '-')
    .replace(/\s*-\s*/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

export function translateSector(sector: string | undefined): string | null {
  if (!sector) return null;
  return SECTOR_ZH[normalizeKey(sector)] ?? sector;
}

export function translateIndustry(industry: string | undefined): string | null {
  if (!industry) return null;
  return INDUSTRY_ZH[normalizeKey(industry)] ?? industry;
}

export interface ProfilesStore {
  listMissingProfiles(): Promise<{ symbol: string }[]>;
  upsertProfiles(rows: ProfileRow[]): Promise<void>;
}

export interface EnrichDeps {
  store: ProfilesStore;
  fetchImpl?: typeof fetch;
  facts?: typeof fetchCompanyFacts;
  /** Max profiles per invocation; 40 (1 subrequest each) stays inside the free-tier cap. */
  maxProfiles?: number;
  concurrency?: number;
  now?: () => Date;
}

export interface EnrichSummary {
  missing: number;
  attempted: number;
  succeeded: number;
  failed: number;
}

/**
 * Fill in Chinese sector/industry for movers that lack a profile.
 * Success-only writes: any per-symbol failure is skipped and retried next run.
 */
export async function enrichProfiles(deps: EnrichDeps): Promise<EnrichSummary> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const factsFn = deps.facts ?? fetchCompanyFacts;
  const maxProfiles = deps.maxProfiles ?? 40;
  const concurrency = deps.concurrency ?? 4;
  const updatedAt = (deps.now ? deps.now() : new Date()).toISOString();

  const missing = await deps.store.listMissingProfiles();
  const targets = missing.slice(0, maxProfiles);

  const rows = await mapPool(targets, concurrency, async (t): Promise<ProfileRow | null> => {
    try {
      const facts = await factsFn(t.symbol, fetchImpl);
      if (!facts) return null;
      const sector = translateSector(facts.sector);
      const industry = translateIndustry(facts.industry);
      if (!sector && !industry) return null;
      return {
        symbol: t.symbol.toUpperCase(),
        sector: sector ?? '',
        industry: industry ?? '',
        updated_at: updatedAt,
      };
    } catch {
      return null;
    }
  });

  const ok = rows.filter((r): r is ProfileRow => r !== null);
  await deps.store.upsertProfiles(ok);
  return {
    missing: missing.length,
    attempted: targets.length,
    succeeded: ok.length,
    failed: targets.length - ok.length,
  };
}
