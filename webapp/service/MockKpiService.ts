import type {
  AppShellMetadata,
  Audience,
  ComparisonRow,
  FeedViewData,
  FifrViewData,
  Incident,
  IncidentCounts,
  IncidentFilter,
  IncidentListItem,
  IncidentSectionData,
  KpiCardItem,
  MockAggregates,
  MockMetadata,
  MockRates,
  Period,
  PyramidTierItem,
  PyramidViewData,
  RateMetric,
  RateSeriesItem,
  SummaryViewData
} from "../domain/types";
import {
  FEED_FILTERS,
  PYRAMID_TIERS,
  buildComparisonValues,
  buildRateSeries,
  calculateHeinrichBenchmark,
  calculateHeinrichK,
  calculateTotalNs,
  calculateVerifiedClosedMonths,
  filterIncidentsBySlice,
  filterIncidentsByYear,
  getCountForFilter,
  isOperationalPeriod,
  normalizePeriodForTab
} from "../domain/metrics";
import type { IKpiService } from "./IKpiService";
import { formatDateShort, formatInt, formatRate } from "../model/formatter";

interface LoadedMockBundle {
  metadata: MockMetadata;
  aggregates: MockAggregates;
  rates: MockRates;
  incidents: Incident[];
}

const SUMMARY_BASE_ROWS: readonly ("fatal" | "severe" | "light" | "micro")[] = [
  "fatal",
  "severe",
  "light",
  "micro"
];

export default class MockKpiService implements IKpiService {
  private readonly baseUrl: string;
  private bundlePromise: Promise<LoadedMockBundle> | null = null;

  public constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  private async loadBundle(): Promise<LoadedMockBundle> {
    if (!this.bundlePromise) {
      this.bundlePromise = Promise.all([
        this.fetchJson<MockMetadata>("metadata.json"),
        this.fetchJson<MockAggregates>("aggregates.json"),
        this.fetchJson<MockRates>("rates.json"),
        this.fetchJson<Incident[]>("incidents.json")
      ]).then(([metadata, aggregates, rates, incidents]) => ({
        metadata,
        aggregates,
        rates,
        incidents
      }));
    }
    return this.bundlePromise;
  }

  private async fetchJson<T>(fileName: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}/${fileName}`);
    if (!response.ok) {
      throw new Error(`Не удалось загрузить mock-файл ${fileName}: ${response.status}`);
    }
    return (await response.json()) as T;
  }

  public async getShellMetadata(): Promise<AppShellMetadata> {
    const { metadata } = await this.loadBundle();
    const verifiedWindow = calculateVerifiedClosedMonths(metadata.updatedAtIso);
    return {
      updatedAtLabel: metadata.updatedAtLabel,
      verifiedMonths: verifiedWindow.months,
      audiences: metadata.audiences,
      periods: {
        day: metadata.periods.day,
        ytd: metadata.periods.ytd,
        verified: `${verifiedWindow.months} месяцев`
      },
      categories: metadata.categories
    };
  }

  public async getSummaryData(
    audience: Audience,
    period: Period,
    selectedFilter: IncidentFilter
  ): Promise<SummaryViewData> {
    const bundle = await this.loadBundle();
    const { metadata, aggregates, rates } = bundle;
    const verifiedWindow = calculateVerifiedClosedMonths(metadata.updatedAtIso);
    const slice = aggregates[audience][period];
    const ytdSlice = aggregates[audience].ytd;
    const audienceRates = rates[audience];

    const totalNs = calculateTotalNs(slice.counts);
    const vppComparison = buildComparisonValues(
      slice.counts,
      slice.prior,
      ytdSlice.counts,
      ytdSlice.prior,
      audienceRates.yearly,
      period,
      "vpp"
    );
    const nsComparison = buildComparisonValues(
      slice.counts,
      slice.prior,
      ytdSlice.counts,
      ytdSlice.prior,
      audienceRates.yearly,
      period,
      "ns"
    );

    const vppLabel = period === "verified" ? "ВПП с начала года" : "ВПП";
    const heroCards: KpiCardItem[] = [
      {
        id: "hero-ns",
        label: "Итого НС",
        value: formatInt(totalNs),
        hint: "",
        selected: selectedFilter === "ns",
        interactive: true,
        variant: "hero",
        actionType: "filter",
        actionValue: "ns"
      },
      {
        id: "hero-vpp",
        label: vppLabel,
        value: formatInt(vppComparison.now),
        hint: "",
        selected: selectedFilter === "vpp",
        interactive: true,
        variant: "hero",
        actionType: "filter",
        actionValue: "vpp"
      }
    ];

    const showRateCards = period === "verified";
    const rateCards: KpiCardItem[] = showRateCards
      ? [
          {
            id: "rate-fifr",
            label: "FIFR",
            value: formatRate(audienceRates.current.fifr),
            hint: `2025, ${verifiedWindow.months} мес.: ${formatRate(audienceRates.prior.fifr)}`,
            selected: false,
            interactive: true,
            variant: "rate",
            actionType: "rateSheet",
            actionValue: "fifr"
          },
          {
            id: "rate-ltifr",
            label: "LTIFR",
            value: formatRate(audienceRates.current.ltifr),
            hint: `2025, ${verifiedWindow.months} мес.: ${formatRate(audienceRates.prior.ltifr)}`,
            selected: false,
            interactive: true,
            variant: "rate",
            actionType: "rateSheet",
            actionValue: "ltifr"
          }
        ]
      : [];

    const rows: ComparisonRow[] = SUMMARY_BASE_ROWS.map((key) => {
      const vals = buildComparisonValues(
        slice.counts,
        slice.prior,
        ytdSlice.counts,
        ytdSlice.prior,
        audienceRates.yearly,
        period,
        key
      );
      return {
        key,
        title: metadata.filterLabels[key],
        ...vals,
        isTotal: false,
        selected: selectedFilter === key
      };
    });

    rows.push({
      key: "ns",
      title: "Итого НС",
      ...nsComparison,
      isTotal: true,
      selected: selectedFilter === "ns"
    });

    rows.push({
      key: "vpp",
      title: vppLabel,
      ...vppComparison,
      isTotal: false,
      selected: selectedFilter === "vpp"
    });

    const incidentPeriod: Period =
      period === "verified" && selectedFilter === "vpp" ? "ytd" : period;
    const incidents = this.buildIncidentSection(bundle, audience, incidentPeriod, selectedFilter);

    const { chartPoints } = buildRateSeries(
      audienceRates.yearly,
      {
        year: verifiedWindow.reportYear,
        fatal: aggregates[audience].verified.counts.fatal,
        fifr: audienceRates.current.fifr,
        ltifr: audienceRates.current.ltifr,
        verifiedMonths: verifiedWindow.months
      },
      "fifr",
      verifiedWindow.reportYear
    );

    return {
      audience,
      period,
      audienceLabel: metadata.audiences[audience],
      periodLabel: period === "verified" ? `${verifiedWindow.months} месяцев` : metadata.periods[period],
      periodRange: metadata.periodRanges[period],
      isOperational: isOperationalPeriod(period),
      showComparison: period !== "day",
      verifiedMonths: verifiedWindow.months,
      heroCards,
      showRateCards,
      rateCards,
      rows,
      selectedFilter,
      sectionTitle:
        selectedFilter === "all" ? "Происшествия" : metadata.filterLabels[selectedFilter],
      canResetFilter: selectedFilter !== "all",
      incidents,
      rateChartPoints: chartPoints
    };
  }

  public async getRateSeriesForSheet(
    audience: Audience,
    metric: RateMetric
  ): Promise<RateSeriesItem[]> {
    const { metadata, aggregates, rates } = await this.loadBundle();
    const verifiedWindow = calculateVerifiedClosedMonths(metadata.updatedAtIso);
    const audienceRates = rates[audience];
    const { chartPoints } = buildRateSeries(
      audienceRates.yearly,
      {
        year: verifiedWindow.reportYear,
        fatal: aggregates[audience].verified.counts.fatal,
        fifr: audienceRates.current.fifr,
        ltifr: audienceRates.current.ltifr,
        verifiedMonths: verifiedWindow.months
      },
      metric,
      verifiedWindow.reportYear
    );
    return chartPoints;
  }

  public async getPyramidData(
    audience: Audience,
    period: Period,
    selectedFilter: IncidentFilter
  ): Promise<PyramidViewData> {
    const bundle = await this.loadBundle();
    const { metadata, aggregates } = bundle;
    const effectivePeriod = normalizePeriodForTab("pyramid", period);
    const counts = aggregates[audience][effectivePeriod].counts;

    const kFactor = calculateHeinrichK(counts.fatal);
    const benchmarkCounts = calculateHeinrichBenchmark(counts.fatal);

    const factTiers: PyramidTierItem[] = PYRAMID_TIERS.map((tier) => ({
      key: tier,
      title: metadata.categories[tier].title,
      color: metadata.categories[tier].color,
      value: counts[tier],
      benchmark: benchmarkCounts[tier],
      selected: selectedFilter === tier
    }));

    const benchmarkTiers: PyramidTierItem[] = PYRAMID_TIERS.map((tier) => ({
      key: tier,
      title: metadata.categories[tier].title,
      color: metadata.categories[tier].color,
      value: benchmarkCounts[tier],
      benchmark: benchmarkCounts[tier],
      selected: false
    }));

    const incidents = this.buildIncidentSection(bundle, audience, effectivePeriod, selectedFilter);

    return {
      audience,
      period: effectivePeriod,
      audienceLabel: metadata.audiences[audience],
      isOperational: isOperationalPeriod(effectivePeriod),
      kFactor,
      benchmarkCounts,
      factTiers,
      benchmarkTiers,
      quotes: metadata.pyramidQuotes,
      selectedFilter,
      sectionTitle:
        selectedFilter === "all" ? "Происшествия" : metadata.filterLabels[selectedFilter],
      canResetFilter: selectedFilter !== "all",
      incidents
    };
  }

  public async getFifrData(audience: Audience, selectedYear?: number): Promise<FifrViewData> {
    const bundle = await this.loadBundle();
    const { metadata, aggregates, rates, incidents: allIncidents } = bundle;
    const verifiedWindow = calculateVerifiedClosedMonths(metadata.updatedAtIso);
    const currentYear = verifiedWindow.reportYear;
    const activeYear = selectedYear ?? currentYear;

    const verifiedSlice = aggregates[audience].verified;
    const audienceRates = rates[audience];
    const { chartPoints, tableRows } = buildRateSeries(
      audienceRates.yearly,
      {
        year: currentYear,
        fatal: verifiedSlice.counts.fatal,
        fifr: audienceRates.current.fifr,
        ltifr: audienceRates.current.ltifr,
        verifiedMonths: verifiedWindow.months
      },
      "fifr",
      activeYear
    );

    const activeRow = tableRows.find((r) => r.year === activeYear) ?? tableRows[0];

    const heroCards: KpiCardItem[] = [
      {
        id: "fifr-fatal",
        label: `Смертельные за ${verifiedWindow.months} месяцев`,
        value: formatInt(verifiedSlice.counts.fatal),
        hint: `2025, ${verifiedWindow.months} мес.: ${formatInt(verifiedSlice.prior.fatal)}`,
        selected: activeYear === currentYear,
        interactive: true,
        variant: "hero",
        actionType: "selectYear",
        actionValue: String(currentYear)
      },
      {
        id: "fifr-rate",
        label: `FIFR за ${verifiedWindow.months} месяцев`,
        value: formatRate(audienceRates.current.fifr),
        hint: `2025, ${verifiedWindow.months} мес.: ${formatRate(audienceRates.prior.fifr)}`,
        selected: false,
        interactive: false,
        variant: "hero",
        actionType: "none",
        actionValue: ""
      }
    ];

    const rawFatal =
      activeYear === currentYear
        ? filterIncidentsBySlice(
            allIncidents,
            audience,
            "verified",
            "fatal",
            metadata.updatedAtIso,
            verifiedWindow
          )
        : filterIncidentsByYear(allIncidents, audience, activeYear, "fatal");

    const fatalItems = rawFatal.map((item) => this.mapIncidentItem(item, metadata));
    const expectedFatalCount = activeRow?.fatal ?? fatalItems.length;

    const emptyText =
      expectedFatalCount > 0
        ? `${formatInt(expectedFatalCount)} смертельных в ${
            activeYear === currentYear
              ? `${verifiedWindow.months} месяцах ${currentYear}`
              : String(activeYear)
          }. Поимённые карточки в демо-срезе — ${currentYear}.`
        : "Смертельные за этот год в срезе не размечены.";

    const sortedHours = [...audienceRates.hours].sort((a, b) => b.year - a.year);
    const showHoursDenominatorHint =
      audienceRates.current.fifr > audienceRates.prior.fifr &&
      (audienceRates.current.hoursMln ?? 0) < (audienceRates.prior.hoursMln ?? 0);

    return {
      audience,
      audienceLabel: metadata.audiences[audience],
      verifiedMonths: verifiedWindow.months,
      heroCards,
      showInsight: audience === "company",
      insightText: metadata.companyFifrInsight,
      chartPoints,
      tableRows,
      selectedYear: activeYear,
      selectedYearLabel: activeRow?.tableLabel ?? String(activeYear),
      showHoursCard: sortedHours.length > 0,
      hoursLines: sortedHours,
      showHoursDenominatorHint,
      incidents: {
        items: fatalItems,
        hasItems: fatalItems.length > 0,
        emptyText,
        showMoreInKub: false,
        moreInKubText: ""
      }
    };
  }

  public async getFeedData(
    audience: Audience,
    period: Period,
    filter: IncidentFilter
  ): Promise<FeedViewData> {
    const bundle = await this.loadBundle();
    const { metadata } = bundle;
    const chips = FEED_FILTERS.map((key) => ({
      key,
      label: metadata.filterShortLabels[key],
      pressed: key === filter
    }));

    return {
      audience,
      period,
      filter,
      isOperational: isOperationalPeriod(period),
      chips,
      incidents: this.buildIncidentSection(bundle, audience, period, filter)
    };
  }

  public async getIncidentById(incidentId: string): Promise<Incident | null> {
    const { incidents } = await this.loadBundle();
    return incidents.find((item) => item.id === incidentId) ?? null;
  }

  private buildIncidentSection(
    bundle: LoadedMockBundle,
    audience: Audience,
    period: Period,
    filter: IncidentFilter
  ): IncidentSectionData {
    const { metadata, aggregates, incidents } = bundle;
    const verifiedWindow = calculateVerifiedClosedMonths(metadata.updatedAtIso);
    const filtered = filterIncidentsBySlice(
      incidents,
      audience,
      period,
      filter,
      metadata.updatedAtIso,
      verifiedWindow
    );
    const namedNsCount = filterIncidentsBySlice(
      incidents,
      audience,
      period,
      "ns",
      metadata.updatedAtIso,
      verifiedWindow
    ).length;

    const counts: IncidentCounts = aggregates[audience][period].counts;
    const totalForFilter = getCountForFilter(counts, filter);
    const showMoreInKub =
      (filter === "all" || filter === "ns") && calculateTotalNs(counts) - namedNsCount > 0;

    const moreParts = [`${counts.severe} тяжёлых`, `${counts.light} лёгких`];
    if (filter === "all") {
      moreParts.push(`${counts.micro} микротравм`);
    }

    return {
      items: filtered.map((item) => this.mapIncidentItem(item, metadata)),
      hasItems: filtered.length > 0,
      emptyText: this.buildEmptyMessage(filter, totalForFilter),
      showMoreInKub,
      moreInKubText: `${moreParts.join(" · ")}.`
    };
  }

  private buildEmptyMessage(filter: IncidentFilter, count: number): string {
    if (count === 0) {
      return "Происшествия для включения в текущий отчёт отсутствуют";
    }
    const genitiveMap: Record<IncidentFilter, string> = {
      all: "происшествий",
      ns: "НС",
      fatal: "смертельных",
      severe: "тяжёлых",
      light: "лёгких",
      micro: "микротравм",
      vpp: "ВПП"
    };
    return `${formatInt(count)} ${genitiveMap[filter]} в АС КУБ. Поимённо в срезе — смертельные и происшествия текущих суток.`;
  }

  private mapIncidentItem(incident: Incident, metadata: MockMetadata): IncidentListItem {
    const cat = metadata.categories[incident.severity];
    const parts = [formatDateShort(incident.occurredAt), cat.title];
    if (incident.contractor) {
      parts.push(incident.contractor);
    }
    return {
      ...incident,
      severityTitle: cat.title,
      severityColor: cat.color,
      subtitle: parts.join(" · ")
    };
  }
}
