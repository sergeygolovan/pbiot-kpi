import JSONModel from "sap/ui/model/json/JSONModel";
import type ToggleButton from "sap/m/ToggleButton";
import type Event from "sap/ui/base/Event";
import BaseController from "./BaseController";
import type { Audience, IncidentFilter, Period } from "../domain/types";
import { normalizeAudience, normalizeFilter, normalizePeriod } from "../domain/metrics";

interface FeedRouteArgs {
  audience?: string;
  period?: string;
  filter?: string;
  incidentId?: string;
}

/**
 * Контроллер экрана «Лента».
 *
 * @namespace pbiot.kpi.controller
 */
export default class Feed extends BaseController {
  private viewModel!: JSONModel;
  private currentAudience: Audience = "company";
  private currentPeriod: Period = "ytd";
  private currentFilter: IncidentFilter = "all";

  public override onInit(): void {
    this.viewModel = new JSONModel({});
    this.getView()?.setModel(this.viewModel, "view");

    const router = this.getRouter();
    router.getRoute("feed")?.attachPatternMatched(this.onRouteMatched, this);
    router.getRoute("feedFiltered")?.attachPatternMatched(this.onRouteMatched, this);
    router.getRoute("feedIncident")?.attachPatternMatched(this.onRouteMatched, this);
  }

  private async onRouteMatched(event: Event): Promise<void> {
    const args = (event.getParameter("arguments" as never) ?? {}) as FeedRouteArgs;
    const audience = normalizeAudience(args.audience);
    const period = normalizePeriod(args.period);
    const filter = normalizeFilter(args.filter);

    this.currentAudience = audience;
    this.currentPeriod = period;
    this.currentFilter = filter;

    this.updateShellState({
      tab: "feed",
      audience,
      period,
      feedFilter: filter
    });

    await this.loadViewData();
    await this.syncIncidentSheet(args.incidentId);
  }

  private async loadViewData(): Promise<void> {
    const data = await this.getKpiService().getFeedData(
      this.currentAudience,
      this.currentPeriod,
      this.currentFilter
    );
    this.viewModel.setData(data, false);
  }

  public onFeedChipPress(event: Event): void {
    const btn = event.getSource() as ToggleButton;
    const filter = btn.getBindingContext("view")?.getProperty("key") as IncidentFilter | undefined;
    if (!filter) {
      return;
    }
    if (filter === this.currentFilter) {
      btn.setPressed(true);
      return;
    }
    this.navigateToSlice({
      tab: "feed",
      audience: this.currentAudience,
      period: this.currentPeriod,
      feedFilter: filter,
      incidentId: null
    });
  }
}
