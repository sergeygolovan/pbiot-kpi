import JSONModel from "sap/ui/model/json/JSONModel";
import type Dialog from "sap/m/Dialog";
import type ListItemBase from "sap/m/ListItemBase";
import type VizFrame from "sap/viz/ui5/controls/VizFrame";
import type Event from "sap/ui/base/Event";
import BaseController from "./BaseController";
import type {
  Audience,
  IncidentFilter,
  KpiCardItem,
  Period,
  RateMetric,
  RateSeriesItem
} from "../domain/types";
import { normalizeAudience, normalizePeriod } from "../domain/metrics";
import { configureRateVizFrame } from "./helper/VizChartHelper";

interface SummaryRouteArgs {
  audience?: string;
  period?: string;
  incidentId?: string;
}

interface RateSheetModel {
  title: string;
  hint: string;
  metric: RateMetric;
  points: RateSeriesItem[];
}

/**
 * Контроллер экрана «Сводка».
 *
 * @namespace pbiot.kpi.controller
 */
export default class Summary extends BaseController {
  private viewModel!: JSONModel;
  private currentAudience: Audience = "company";
  private currentPeriod: Period = "ytd";
  private selectedFilter: IncidentFilter = "all";
  private rateChartDialog: Dialog | null = null;
  private rateChartModel: JSONModel | null = null;

  public override onInit(): void {
    this.viewModel = new JSONModel({});
    this.getView()?.setModel(this.viewModel, "view");

    const router = this.getRouter();
    router.getRoute("summary")?.attachPatternMatched(this.onRouteMatched, this);
    router.getRoute("summaryIncident")?.attachPatternMatched(this.onRouteMatched, this);
  }

  private async onRouteMatched(event: Event): Promise<void> {
    const args = (event.getParameter("arguments" as never) ?? {}) as SummaryRouteArgs;
    const audience = normalizeAudience(args.audience);
    const period = normalizePeriod(args.period);

    if (audience !== this.currentAudience || period !== this.currentPeriod) {
      this.selectedFilter = "all";
    }

    this.currentAudience = audience;
    this.currentPeriod = period;

    this.updateShellState({ tab: "summary", audience, period });
    await this.loadViewData();
    await this.syncIncidentSheet(args.incidentId);
  }

  private async loadViewData(): Promise<void> {
    const data = await this.getKpiService().getSummaryData(
      this.currentAudience,
      this.currentPeriod,
      this.selectedFilter
    );
    this.viewModel.setData(data, false);
  }

  public async onKpiCardPress(event: Event): Promise<void> {
    const item = event.getSource() as ListItemBase;
    const card = item.getBindingContext("view")?.getObject() as KpiCardItem | undefined;
    if (!card || !card.interactive) {
      return;
    }

    if (card.actionType === "filter") {
      const nextFilter = card.actionValue as IncidentFilter;
      this.selectedFilter = this.selectedFilter === nextFilter ? "all" : nextFilter;
      await this.loadViewData();
      return;
    }

    if (card.actionType === "rateSheet") {
      await this.openRateChartSheet(card.actionValue as RateMetric);
    }
  }

  public async onSummaryRowPress(event: Event): Promise<void> {
    const item = event.getSource() as ListItemBase;
    const key = item.getBindingContext("view")?.getProperty("key") as IncidentFilter | undefined;
    if (!key) {
      return;
    }
    this.selectedFilter = this.selectedFilter === key ? "all" : key;
    await this.loadViewData();
  }

  public async onResetSectionFilter(): Promise<void> {
    this.selectedFilter = "all";
    await this.loadViewData();
  }

  private async openRateChartSheet(metric: RateMetric): Promise<void> {
    const [points, bundle] = await Promise.all([
      this.getKpiService().getRateSeriesForSheet(this.currentAudience, metric),
      this.getResourceBundle()
    ]);

    const verifiedMonths = this.getAppState().verifiedMonths;
    const sheetData: RateSheetModel = {
      title: metric.toUpperCase(),
      hint: bundle.getText("summaryRateSheetHint", [verifiedMonths]) ?? "",
      metric,
      points
    };

    if (!this.rateChartModel) {
      this.rateChartModel = new JSONModel(sheetData);
    } else {
      this.rateChartModel.setData(sheetData, false);
    }

    if (!this.rateChartDialog) {
      this.rateChartDialog = (await this.loadFragment({
        name: "pbiot.kpi.view.fragment.RateChartSheet"
      })) as Dialog;
      this.rateChartDialog.setModel(this.rateChartModel, "chart");
    }

    const vizFrame = this.byId("rateVizFrame") as VizFrame | undefined;
    if (vizFrame) {
      const latestYear = points[points.length - 1]?.year ?? null;
      configureRateVizFrame(vizFrame, points, metric, latestYear);
    }

    this.rateChartDialog.open();
  }

  public onRateChartSelect(): void {
    // В обзорной шторке графика выбор года носит ознакомительный характер
  }

  public onCloseRateChartSheet(): void {
    this.rateChartDialog?.close();
  }

  public override onExit(): void {
    super.onExit();
    if (this.rateChartDialog) {
      this.rateChartDialog.destroy();
      this.rateChartDialog = null;
    }
  }
}
