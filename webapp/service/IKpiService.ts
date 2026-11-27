import type {
  AppShellMetadata,
  Audience,
  FeedViewData,
  FifrViewData,
  Incident,
  IncidentFilter,
  Period,
  PyramidViewData,
  RateMetric,
  RateSeriesItem,
  SummaryViewData
} from "../domain/types";

/**
 * Абстракция источника данных ПБиОТ (DIP / ISP).
 * Текущая реализация — MockKpiService поверх localService/mockdata.
 * При интеграции с АС КУБ заменяется на OData-реализацию в Component.ts без изменения UI.
 */
export interface IKpiService {
  getShellMetadata(): Promise<AppShellMetadata>;
  getSummaryData(
    audience: Audience,
    period: Period,
    selectedFilter: IncidentFilter
  ): Promise<SummaryViewData>;
  getRateSeriesForSheet(audience: Audience, metric: RateMetric): Promise<RateSeriesItem[]>;
  getPyramidData(
    audience: Audience,
    period: Period,
    selectedFilter: IncidentFilter
  ): Promise<PyramidViewData>;
  getFifrData(audience: Audience, selectedYear?: number): Promise<FifrViewData>;
  getFeedData(
    audience: Audience,
    period: Period,
    filter: IncidentFilter
  ): Promise<FeedViewData>;
  getIncidentById(incidentId: string): Promise<Incident | null>;
}
