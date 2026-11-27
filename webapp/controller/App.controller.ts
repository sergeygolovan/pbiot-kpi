import type Event from "sap/ui/base/Event";
import type SegmentedButtonItem from "sap/m/SegmentedButtonItem";
import type ToggleButton from "sap/m/ToggleButton";
import BaseController from "./BaseController";
import type { AppTab, Audience, Period } from "../domain/types";
import { normalizeAudience, normalizePeriod } from "../domain/metrics";

/**
 * Контроллер корневой оболочки приложения (шапка срезов и нижние вкладки).
 *
 * @namespace pbiot.kpi.controller
 */
export default class App extends BaseController {
  public override onInit(): void {
    this.getRouter().getRoute("default")?.attachPatternMatched(this.onDefaultRouteMatched, this);
  }

  private onDefaultRouteMatched(): void {
    this.navigateToSlice({ tab: "summary", audience: "company", period: "ytd" }, true);
  }

  public onAudienceChange(event: Event): void {
    const item = event.getParameter("item" as never) as SegmentedButtonItem | undefined;
    const audience: Audience = normalizeAudience(item?.getKey());
    this.navigateToSlice({ audience }, true);
  }

  public onPeriodChange(event: Event): void {
    const item = event.getParameter("item" as never) as SegmentedButtonItem | undefined;
    const period: Period = normalizePeriod(item?.getKey());
    this.navigateToSlice({ period }, true);
  }

  public onTabPress(event: Event, tab: AppTab): void {
    const state = this.getAppState();
    const button = event.getSource() as ToggleButton;
    if (state.tab === tab) {
      button.setPressed(true);
      return;
    }
    this.navigateToSlice({
      tab,
      feedFilter: tab === "feed" ? "all" : state.feedFilter,
      incidentId: null
    });
  }
}
