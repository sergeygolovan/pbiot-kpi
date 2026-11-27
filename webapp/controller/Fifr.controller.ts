import JSONModel from "sap/ui/model/json/JSONModel";
import type ListItemBase from "sap/m/ListItemBase";
import type VizFrame from "sap/viz/ui5/controls/VizFrame";
import type Event from "sap/ui/base/Event";
import BaseController from "./BaseController";
import type { Audience, KpiCardItem, RateSeriesItem } from "../domain/types";
import { normalizeAudience } from "../domain/metrics";
import { configureRateVizFrame, extractSelectedYearFromVizEvent } from "./helper/VizChartHelper";

interface FifrRouteArgs {
  audience?: string;
  incidentId?: string;
}

/**
 * Контроллер экрана «FIFR».
 *
 * @namespace pbiot.kpi.controller
 */
export default class Fifr extends BaseController {
  private viewModel!: JSONModel;
  private chartModel!: JSONModel;
  private currentAudience: Audience = "company";
  private selectedYear: number | undefined;
  private chartPoints: RateSeriesItem[] = [];

  public override onInit(): void {
    this.viewModel = new JSONModel({});
    this.chartModel = new JSONModel({ points: [] });
    this.getView()?.setModel(this.viewModel, "view");
    this.getView()?.setModel(this.chartModel, "chart");

    const router = this.getRouter();
    router.getRoute("fifr")?.attachPatternMatched(this.onRouteMatched, this);
    router.getRoute("fifrIncident")?.attachPatternMatched(this.onRouteMatched, this);
  }

  private async onRouteMatched(event: Event): Promise<void> {
    const args = (event.getParameter("arguments" as never) ?? {}) as FifrRouteArgs;
    const audience = normalizeAudience(args.audience);

    if (audience !== this.currentAudience) {
      this.selectedYear = undefined;
    }
    this.currentAudience = audience;

    // Не затираем выбранный пользователем ранее период (BR-15)
    this.updateShellState({ tab: "fifr", audience });
    await this.loadViewData();
    await this.syncIncidentSheet(args.incidentId);
  }

  private async loadViewData(): Promise<void> {
    const data = await this.getKpiService().getFifrData(this.currentAudience, this.selectedYear);
    this.selectedYear = data.selectedYear;
    this.chartPoints = data.chartPoints;

    this.viewModel.setData(data, false);
    this.chartModel.setData({ points: data.chartPoints }, false);

    const vizFrame = this.byId("rateVizFrame") as VizFrame | undefined;
    if (vizFrame) {
      configureRateVizFrame(vizFrame, data.chartPoints, "fifr", data.selectedYear);
    }
  }

  public async onKpiCardPress(event: Event): Promise<void> {
    const item = event.getSource() as ListItemBase;
    const card = item.getBindingContext("view")?.getObject() as KpiCardItem | undefined;
    if (!card || !card.interactive || card.actionType !== "selectYear") {
      return;
    }
    const year = Number(card.actionValue);
    if (!Number.isNaN(year) && year !== this.selectedYear) {
      this.selectedYear = year;
      await this.loadViewData();
    }
  }

  public async onFifrYearRowPress(event: Event): Promise<void> {
    const item = event.getSource() as ListItemBase;
    const year = item.getBindingContext("view")?.getProperty("year") as number | undefined;
    if (year !== undefined && year !== this.selectedYear) {
      this.selectedYear = year;
      await this.loadViewData();
    }
  }

  public async onRateChartSelect(event: Event): Promise<void> {
    const year = extractSelectedYearFromVizEvent(event, this.chartPoints);
    if (year !== null && year !== this.selectedYear) {
      this.selectedYear = year;
      await this.loadViewData();
    }
  }
}
