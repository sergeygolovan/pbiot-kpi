import UIComponent from "sap/ui/core/UIComponent";
import JSONModel from "sap/ui/model/json/JSONModel";
import type { IKpiService } from "./service/IKpiService";
import MockKpiService from "./service/MockKpiService";
import type { AppTab, Audience, IncidentFilter, Period } from "./domain/types";

export interface AppStateData {
  tab: AppTab;
  audience: Audience;
  period: Period;
  feedFilter: IncidentFilter;
  updatedAtLabel: string;
  verifiedMonths: number;
  showPeriodRow: boolean;
  showDayPeriod: boolean;
  kubBaseUrl: string;
}

/**
 * @namespace pbiot.kpi
 */
export default class Component extends UIComponent {
  public static metadata = {
    manifest: "json",
    interfaces: ["sap.ui.core.IAsyncContentCreation"]
  };

  private kpiService!: IKpiService;

  public override init(): void {
    super.init();

    const mockDataBaseUrl = sap.ui.require.toUrl("pbiot/kpi/localService/mockdata");
    this.kpiService = new MockKpiService(mockDataBaseUrl);

    const manifestConfig = (this.getManifestEntry("/sap.ui5/config") ?? {}) as {
      kubBaseUrl?: string;
    };

    const initialState: AppStateData = {
      tab: "summary",
      audience: "company",
      period: "ytd",
      feedFilter: "all",
      updatedAtLabel: "",
      verifiedMonths: 7,
      showPeriodRow: true,
      showDayPeriod: true,
      kubBaseUrl: manifestConfig.kubBaseUrl ?? ""
    };

    const appModel = new JSONModel(initialState);
    this.setModel(appModel, "app");

    void this.kpiService.getShellMetadata().then((meta) => {
      appModel.setProperty("/updatedAtLabel", meta.updatedAtLabel);
      appModel.setProperty("/verifiedMonths", meta.verifiedMonths);
    });

    void this.rootControlLoaded().then(() => {
      this.getRouter().initialize();
    });
  }

  public getKpiService(): IKpiService {
    return this.kpiService;
  }
}
