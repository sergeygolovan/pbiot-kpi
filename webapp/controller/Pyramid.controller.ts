import JSONModel from "sap/ui/model/json/JSONModel";
import type Event from "sap/ui/base/Event";
import BaseController from "./BaseController";
import type { Audience, IncidentFilter, Period } from "../domain/types";
import { normalizeAudience, normalizePeriod, normalizePeriodForTab } from "../domain/metrics";
import type { HeinrichPyramid$SelectTierEvent } from "../control/HeinrichPyramid";

interface PyramidRouteArgs {
  audience?: string;
  period?: string;
  incidentId?: string;
}

/**
 * Контроллер экрана «Пирамида Хайнриха».
 *
 * @namespace pbiot.kpi.controller
 */
export default class Pyramid extends BaseController {
  private viewModel!: JSONModel;
  private currentAudience: Audience = "company";
  private currentPeriod: Period = "ytd";
  private selectedFilter: IncidentFilter = "all";

  public override onInit(): void {
    this.viewModel = new JSONModel({});
    this.getView()?.setModel(this.viewModel, "view");

    const router = this.getRouter();
    router.getRoute("pyramid")?.attachPatternMatched(this.onRouteMatched, this);
    router.getRoute("pyramidIncident")?.attachPatternMatched(this.onRouteMatched, this);
  }

  private async onRouteMatched(event: Event): Promise<void> {
    const args = (event.getParameter("arguments" as never) ?? {}) as PyramidRouteArgs;
    const audience = normalizeAudience(args.audience);
    const rawPeriod = normalizePeriod(args.period);
    const period = normalizePeriodForTab("pyramid", rawPeriod);

    // BRULE-03: на пирамиде период «Сутки» переводится в «С начала года»
    if (rawPeriod !== period) {
      this.navigateToSlice(
        { tab: "pyramid", audience, period, incidentId: args.incidentId ?? null },
        true
      );
      return;
    }

    if (audience !== this.currentAudience || period !== this.currentPeriod) {
      this.selectedFilter = "all";
    }

    this.currentAudience = audience;
    this.currentPeriod = period;

    this.updateShellState({ tab: "pyramid", audience, period });
    await this.loadViewData();
    await this.syncIncidentSheet(args.incidentId);
  }

  private async loadViewData(): Promise<void> {
    const data = await this.getKpiService().getPyramidData(
      this.currentAudience,
      this.currentPeriod,
      this.selectedFilter
    );
    this.viewModel.setData(data, false);
  }

  public async onSelectPyramidTier(event: HeinrichPyramid$SelectTierEvent): Promise<void> {
    const tierKey = event.getParameter("tierKey") as IncidentFilter | undefined;
    if (!tierKey) {
      return;
    }
    this.selectedFilter = this.selectedFilter === tierKey ? "all" : tierKey;
    await this.loadViewData();
  }

  public async onResetSectionFilter(): Promise<void> {
    this.selectedFilter = "all";
    await this.loadViewData();
  }
}
