export type Audience = "company" | "contractors";
export type Period = "day" | "ytd" | "verified";
export type Severity = "fatal" | "severe" | "light" | "micro" | "vpp";
export type PyramidSeverity = "fatal" | "severe" | "light" | "micro";
export type IncidentFilter = "all" | "ns" | Severity;
export type AppTab = "summary" | "pyramid" | "fifr" | "feed";
export type RateMetric = "fifr" | "ltifr";

export interface CategoryMeta {
  title: string;
  short: string;
  color: string;
  tone: string;
}

export interface IncidentCounts {
  fatal: number;
  severe: number;
  light: number;
  micro: number;
  vpp: number;
}

export interface PeriodAggregate {
  counts: IncidentCounts;
  prior: IncidentCounts;
}

export interface YearlyRatePoint {
  year: number;
  fatal: number;
  severe: number;
  light: number;
  fifr: number;
  ltifr: number;
}

export interface CurrentRates {
  fifr: number;
  ltifr: number;
  hoursMln?: number;
}

export interface HoursPoint {
  year: number;
  hoursMln: number;
}

export interface AudienceRates {
  current: CurrentRates;
  prior: CurrentRates;
  yearly: YearlyRatePoint[];
  hours: HoursPoint[];
}

export interface Incident {
  id: string;
  kubId: string;
  occurredAt: string;
  severity: Severity;
  isVpp: boolean;
  audience: Audience;
  org: string;
  contractor: string | null;
  title: string;
  description: string;
  place: string;
  hasInvestigation: boolean;
}

export interface IncidentListItem extends Incident {
  severityTitle: string;
  severityColor: string;
  subtitle: string;
}

export interface MockMetadata {
  sourceSystem: string;
  updatedAtIso: string;
  updatedAtLabel: string;
  periodRanges: Record<Period, string>;
  audiences: Record<Audience, string>;
  periods: Record<Period, string>;
  categories: Record<Severity, CategoryMeta>;
  filterLabels: Record<IncidentFilter, string>;
  filterShortLabels: Record<IncidentFilter, string>;
  pyramidQuotes: string[];
  companyFifrInsight: string;
}

export type MockAggregates = Record<Audience, Record<Period, PeriodAggregate>>;
export type MockRates = Record<Audience, AudienceRates>;

export interface VerifiedWindowInfo {
  months: number;
  reportYear: number;
}

export interface KpiCardItem {
  id: string;
  label: string;
  value: string;
  hint: string;
  selected: boolean;
  interactive: boolean;
  variant: "hero" | "rate";
  actionType: "filter" | "rateSheet" | "selectYear" | "none";
  actionValue: string;
}

export interface ComparisonRow {
  key: IncidentFilter;
  title: string;
  now: number | null;
  y2025: number | null;
  y2024: number | null;
  y2023: number | null;
  avg: number | null;
  isTotal: boolean;
  selected: boolean;
}

export interface RateSeriesItem {
  year: number;
  axisLabel: string;
  tableLabel: string;
  fatal: number | null;
  fifr: number;
  ltifr: number;
  value: number;
  isPartial: boolean;
  selected: boolean;
}

export interface PyramidTierItem {
  key: PyramidSeverity;
  title: string;
  color: string;
  value: number;
  benchmark: number;
  selected: boolean;
}

export interface IncidentSectionData {
  items: IncidentListItem[];
  hasItems: boolean;
  emptyText: string;
  showMoreInKub: boolean;
  moreInKubText: string;
}

export interface SummaryViewData {
  audience: Audience;
  period: Period;
  audienceLabel: string;
  periodLabel: string;
  periodRange: string;
  isOperational: boolean;
  showComparison: boolean;
  verifiedMonths: number;
  heroCards: KpiCardItem[];
  showRateCards: boolean;
  rateCards: KpiCardItem[];
  rows: ComparisonRow[];
  selectedFilter: IncidentFilter;
  sectionTitle: string;
  canResetFilter: boolean;
  incidents: IncidentSectionData;
  rateChartPoints: RateSeriesItem[];
}

export interface PyramidViewData {
  audience: Audience;
  period: Period;
  audienceLabel: string;
  isOperational: boolean;
  kFactor: number;
  benchmarkCounts: Record<PyramidSeverity, number>;
  factTiers: PyramidTierItem[];
  benchmarkTiers: PyramidTierItem[];
  quotes: string[];
  selectedFilter: IncidentFilter;
  sectionTitle: string;
  canResetFilter: boolean;
  incidents: IncidentSectionData;
}

export interface FifrViewData {
  audience: Audience;
  audienceLabel: string;
  verifiedMonths: number;
  heroCards: KpiCardItem[];
  showInsight: boolean;
  insightText: string;
  chartPoints: RateSeriesItem[];
  tableRows: RateSeriesItem[];
  selectedYear: number;
  selectedYearLabel: string;
  showHoursCard: boolean;
  hoursLines: { year: number; hoursMln: number }[];
  showHoursDenominatorHint: boolean;
  incidents: IncidentSectionData;
}

export interface FeedChipItem {
  key: IncidentFilter;
  label: string;
  pressed: boolean;
}

export interface FeedViewData {
  audience: Audience;
  period: Period;
  filter: IncidentFilter;
  isOperational: boolean;
  chips: FeedChipItem[];
  incidents: IncidentSectionData;
}

export interface AppShellMetadata {
  updatedAtLabel: string;
  verifiedMonths: number;
  audiences: Record<Audience, string>;
  periods: Record<Period, string>;
  categories: Record<Severity, CategoryMeta>;
}
