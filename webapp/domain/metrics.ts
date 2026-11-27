import type {
  AppTab,
  Audience,
  Incident,
  IncidentCounts,
  IncidentFilter,
  Period,
  PyramidSeverity,
  RateMetric,
  RateSeriesItem,
  VerifiedWindowInfo,
  YearlyRatePoint
} from "./types";

export const VALID_AUDIENCES: readonly Audience[] = ["company", "contractors"];
export const VALID_PERIODS: readonly Period[] = ["day", "ytd", "verified"];
export const PYRAMID_PERIODS: readonly Period[] = ["ytd", "verified"];
export const PYRAMID_TIERS: readonly PyramidSeverity[] = ["fatal", "severe", "light", "micro"];
export const FEED_FILTERS: readonly IncidentFilter[] = [
  "all",
  "ns",
  "fatal",
  "severe",
  "light",
  "micro",
  "vpp"
];

/**
 * BRULE-01: «Итого НС» = смертельные + тяжёлые + лёгкие.
 * Микротравмы и ВПП отображаются отдельно и в «Итого НС» не включаются.
 */
export function calculateTotalNs(counts: Pick<IncidentCounts, "fatal" | "severe" | "light">): number {
  return counts.fatal + counts.severe + counts.light;
}

/**
 * BRULE-02: Коэффициент масштабирования пирамиды Хайнриха K = max(1, fatal).
 */
export function calculateHeinrichK(fatalCount: number): number {
  return Math.max(1, Math.floor(fatalCount));
}

/**
 * BRULE-02: Динамический ориентир пирамиды Хайнриха K : 30K : 300K : 3000K.
 * ВПП в пирамиду не входит.
 */
export function calculateHeinrichBenchmark(fatalCount: number): Record<PyramidSeverity, number> {
  const k = calculateHeinrichK(fatalCount);
  return {
    fatal: k,
    severe: 30 * k,
    light: 300 * k,
    micro: 3000 * k
  };
}

/**
 * BRULE-06: «Сутки» и «С начала года» — оперативные неверифицированные периоды.
 */
export function isOperationalPeriod(period: Period): boolean {
  return period === "day" || period === "ytd";
}

/**
 * BRULE-03: Для пирамиды доступны только «С начала года» и «N месяцев».
 */
export function normalizePeriodForTab(tab: AppTab, period: Period): Period {
  if (tab === "pyramid" && period === "day") {
    return "ytd";
  }
  return period;
}

export function normalizeAudience(value?: string): Audience {
  return value === "contractors" ? "contractors" : "company";
}

export function normalizePeriod(value?: string): Period {
  if (value === "day" || value === "ytd" || value === "verified") {
    return value;
  }
  if (value === "m7") {
    return "verified";
  }
  return "ytd";
}

export function normalizeFilter(value?: string): IncidentFilter {
  if (value && (FEED_FILTERS as readonly string[]).includes(value)) {
    return value as IncidentFilter;
  }
  return "all";
}

/**
 * BRULE-07: Верифицированные значения за закрытый календарный месяц доступны с 15-го числа
 * следующего месяца; исключение — январь, когда данные за декабрь предыдущего года
 * стабилизируются начиная с 25 января.
 */
export function calculateVerifiedClosedMonths(referenceIsoDate: string): VerifiedWindowInfo {
  const datePart = referenceIsoDate.slice(0, 10);
  const [yearStr, monthStr, dayStr] = datePart.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr); // 1..12
  const day = Number(dayStr);

  if (month === 1) {
    return day >= 25
      ? { months: 12, reportYear: year - 1 }
      : { months: 11, reportYear: year - 1 };
  }

  if (month === 2) {
    return day >= 15
      ? { months: 1, reportYear: year }
      : { months: 12, reportYear: year - 1 };
  }

  const closedMonths = day >= 15 ? month - 1 : month - 2;
  return {
    months: Math.max(1, closedMonths),
    reportYear: year
  };
}

/**
 * BRULE-05 и BRULE-08:
 * - «НС» включает смертельные, тяжёлые и лёгкие.
 * - Происшествие с одновременной классификацией НС и ВПП (isVpp === true)
 *   доступно в обеих категориях.
 */
export function matchesIncidentFilter(incident: Incident, filter: IncidentFilter): boolean {
  if (filter === "all") {
    return true;
  }
  if (filter === "ns") {
    return (
      incident.severity === "fatal" ||
      incident.severity === "severe" ||
      incident.severity === "light"
    );
  }
  if (filter === "vpp") {
    return incident.severity === "vpp" || incident.isVpp;
  }
  return incident.severity === filter;
}

function getLastDayOfMonth(year: number, month: number): string {
  const dt = new Date(Date.UTC(year, month, 0));
  const m = String(month).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function getPreviousDateIso(dateIso: string): string {
  const [y, m, d] = dateIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - 1));
  return dt.toISOString().slice(0, 10);
}

export function filterIncidentsBySlice(
  incidents: readonly Incident[],
  audience: Audience,
  period: Period,
  filter: IncidentFilter,
  referenceIsoDate: string,
  verifiedWindow: VerifiedWindowInfo
): Incident[] {
  const refDate = referenceIsoDate.slice(0, 10);
  const refYear = Number(refDate.slice(0, 4));

  let startDate: string;
  let endDate: string;
  if (period === "day") {
    startDate = getPreviousDateIso(refDate);
    endDate = refDate;
  } else if (period === "verified") {
    startDate = `${verifiedWindow.reportYear}-01-01`;
    endDate = getLastDayOfMonth(verifiedWindow.reportYear, verifiedWindow.months);
  } else {
    startDate = `${refYear}-01-01`;
    endDate = refDate;
  }

  return incidents
    .filter((item) => {
      if (item.audience !== audience) {
        return false;
      }
      const dateOnly = item.occurredAt.slice(0, 10);
      if (dateOnly < startDate || dateOnly > endDate) {
        return false;
      }
      return matchesIncidentFilter(item, filter);
    })
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
}

export function filterIncidentsByYear(
  incidents: readonly Incident[],
  audience: Audience,
  year: number,
  filter: IncidentFilter
): Incident[] {
  const prefix = `${year}-`;
  return incidents
    .filter(
      (item) =>
        item.audience === audience &&
        item.occurredAt.startsWith(prefix) &&
        matchesIncidentFilter(item, filter)
    )
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
}

export function calculateRoundedAverage(values: readonly (number | null)[]): number | null {
  const defined = values.filter((v): v is number => v !== null);
  if (defined.length === 0) {
    return null;
  }
  const sum = defined.reduce((acc, v) => acc + v, 0);
  return Math.round(sum / defined.length);
}

export function getCountForFilter(counts: IncidentCounts, filter: IncidentFilter): number {
  if (filter === "ns") {
    return calculateTotalNs(counts);
  }
  if (filter === "all") {
    return calculateTotalNs(counts) + counts.micro + counts.vpp;
  }
  return counts[filter];
}

export function buildComparisonValues(
  currentCounts: IncidentCounts,
  priorCounts: IncidentCounts,
  ytdCounts: IncidentCounts,
  ytdPriorCounts: IncidentCounts,
  yearly: readonly YearlyRatePoint[],
  period: Period,
  filter: Exclude<IncidentFilter, "all">
): {
  now: number | null;
  y2025: number | null;
  y2024: number | null;
  y2023: number | null;
  avg: number | null;
} {
  const now = getCountForFilter(currentCounts, filter);

  if (period === "day") {
    return { now, y2025: null, y2024: null, y2023: null, avg: null };
  }

  if (filter === "vpp" && period === "verified") {
    return {
      now: ytdCounts.vpp,
      y2025: ytdPriorCounts.vpp,
      y2024: null,
      y2023: null,
      avg: null
    };
  }

  const raw2025 = getCountForFilter(priorCounts, filter);
  const y2025 = period === "verified" && filter === "micro" && raw2025 === 0 ? null : raw2025;

  const findYearValue = (targetYear: number): number | null => {
    const row = yearly.find((item) => item.year === targetYear);
    if (!row) {
      return null;
    }
    if (filter === "ns") {
      return calculateTotalNs(row);
    }
    if (filter === "fatal" || filter === "severe" || filter === "light") {
      return row[filter];
    }
    return null;
  };

  const y2024 = findYearValue(2024);
  const y2023 = findYearValue(2023);
  const avg = calculateRoundedAverage([y2025, y2024, y2023]);

  return { now, y2025, y2024, y2023, avg };
}

/**
 * Раздел 8 БТ:
 * - На графике годы идут слева направо по возрастанию (2020, 2021, ..., 2025, 7м).
 * - В таблице исторической динамики отображаются оба коэффициента FIFR и LTIFR;
 *   сверху текущие N месяцев, далее календарные годы по убыванию.
 */
export function buildRateSeries(
  yearly: readonly YearlyRatePoint[],
  current: { year: number; fatal: number | null; fifr: number; ltifr: number; verifiedMonths: number },
  metric: RateMetric,
  selectedYear: number
): { chartPoints: RateSeriesItem[]; tableRows: RateSeriesItem[] } {
  const partialItem: RateSeriesItem = {
    year: current.year,
    axisLabel: `${current.verifiedMonths}м`,
    tableLabel: `${current.verifiedMonths} мес.`,
    fatal: current.fatal,
    fifr: current.fifr,
    ltifr: current.ltifr,
    value: current[metric],
    isPartial: true,
    selected: selectedYear === current.year
  };

  const sortedAsc = [...yearly]
    .sort((a, b) => a.year - b.year)
    .map(
      (item): RateSeriesItem => ({
        year: item.year,
        axisLabel: String(item.year).slice(2),
        tableLabel: String(item.year),
        fatal: item.fatal,
        fifr: item.fifr,
        ltifr: item.ltifr,
        value: item[metric],
        isPartial: false,
        selected: selectedYear === item.year
      })
    );

  const chartPoints = [...sortedAsc, partialItem];
  const tableRows = [partialItem, ...[...sortedAsc].reverse()];

  return { chartPoints, tableRows };
}
