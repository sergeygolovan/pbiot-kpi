import Controller from "sap/ui/core/mvc/Controller";
import Fragment from "sap/ui/core/Fragment";
import type Control from "sap/ui/core/Control";
import type Router from "sap/m/routing/Router";
import JSONModel from "sap/ui/model/json/JSONModel";
import type ResourceModel from "sap/ui/model/resource/ResourceModel";
import type ResourceBundle from "sap/base/i18n/ResourceBundle";
import type Dialog from "sap/m/Dialog";
import MessageToast from "sap/m/MessageToast";
import type ListItemBase from "sap/m/ListItemBase";
import type Event from "sap/ui/base/Event";
import type Component from "../Component";
import type { AppStateData } from "../Component";
import type { IKpiService } from "../service/IKpiService";
import type { AppTab, Audience, Incident, IncidentFilter, Period } from "../domain/types";
import { normalizePeriodForTab } from "../domain/metrics";
import formatter, { formatDateFull } from "../model/formatter";

interface IncidentSheetViewModel {
  id: string;
  kubId: string;
  severityTitle: string;
  metaLine: string;
  title: string;
  description: string;
  org: string;
  contractor: string;
  hasContractor: boolean;
  place: string;
  hasInvestigation: boolean;
  actionButtonText: string;
}

/**
 * Базовый контроллер (DRY):
 * единый доступ к Router, IKpiService, моделям состояния и модальной шторке происшествия.
 *
 * @namespace pbiot.kpi.controller
 */
export default abstract class BaseController extends Controller {
  public readonly formatter = formatter;

  private incidentDialog: Dialog | null = null;
  private incidentDialogModel: JSONModel | null = null;

  protected getAppComponent(): Component {
    return this.getOwnerComponent() as Component;
  }

  protected getRouter(): Router {
    return this.getAppComponent().getRouter() as Router;
  }

  protected getKpiService(): IKpiService {
    return this.getAppComponent().getKpiService();
  }

  protected getAppModel(): JSONModel {
    return this.getAppComponent().getModel("app") as JSONModel;
  }

  protected getAppState(): AppStateData {
    return this.getAppModel().getData() as AppStateData;
  }

  protected async getResourceBundle(): Promise<ResourceBundle> {
    const i18nModel = this.getAppComponent().getModel("i18n") as ResourceModel;
    return await i18nModel.getResourceBundle();
  }

  /**
   * Fragment.load есть с 1.58. Controller.loadFragment появился только в 1.93.
   */
  protected async loadXmlFragment(fragmentName: string): Promise<Control> {
    const view = this.getView();
    if (!view) {
      throw new Error("Представление ещё не создано");
    }
    const content = await Fragment.load({
      id: view.getId(),
      name: fragmentName,
      type: "XML",
      controller: this
    });
    const controls = Array.isArray(content) ? content : [content];
    controls.forEach((control) => {
      view.addDependent(control);
    });
    const root = controls[0];
    if (!root) {
      throw new Error("Фрагмент не содержит контролов");
    }
    return root;
  }

  protected updateShellState(patch: Partial<AppStateData>): void {
    const model = this.getAppModel();
    const current = this.getAppState();
    const next: AppStateData = { ...current, ...patch };
    next.showPeriodRow = next.tab !== "fifr";
    next.showDayPeriod = next.tab !== "pyramid";
    model.setData(next, false);
  }

  /**
   * BR-15: Навигация с сохранением текущих срезов (аудитория, период, фильтр ленты).
   */
  protected navigateToSlice(
    options: {
      tab?: AppTab;
      audience?: Audience;
      period?: Period;
      feedFilter?: IncidentFilter;
      incidentId?: string | null;
    },
    replace = false
  ): void {
    const state = this.getAppState();
    const tab = options.tab ?? state.tab;
    const audience = options.audience ?? state.audience;
    const rawPeriod = options.period ?? state.period;
    const period = normalizePeriodForTab(tab, rawPeriod);
    const feedFilter = options.feedFilter ?? state.feedFilter;
    const incidentId = options.incidentId ?? null;

    const router = this.getRouter();

    if (tab === "summary") {
      if (incidentId) {
        router.navTo("summaryIncident", { audience, period, incidentId }, undefined, replace);
      } else {
        router.navTo("summary", { audience, period }, undefined, replace);
      }
      return;
    }

    if (tab === "pyramid") {
      if (incidentId) {
        router.navTo("pyramidIncident", { audience, period, incidentId }, undefined, replace);
      } else {
        router.navTo("pyramid", { audience, period }, undefined, replace);
      }
      return;
    }

    if (tab === "fifr") {
      if (incidentId) {
        router.navTo("fifrIncident", { audience, incidentId }, undefined, replace);
      } else {
        router.navTo("fifr", { audience }, undefined, replace);
      }
      return;
    }

    if (incidentId) {
      router.navTo(
        "feedIncident",
        { audience, period, filter: feedFilter, incidentId },
        undefined,
        replace
      );
    } else if (feedFilter !== "all") {
      router.navTo("feedFiltered", { audience, period, filter: feedFilter }, undefined, replace);
    } else {
      router.navTo("feed", { audience, period }, undefined, replace);
    }
  }

  public onIncidentItemPress(event: Event): void {
    const item = event.getSource() as ListItemBase;
    const ctx = item.getBindingContext("view");
    const incidentId = ctx?.getProperty("id") as string | undefined;
    if (incidentId) {
      this.navigateToSlice({ incidentId });
    }
  }

  protected async syncIncidentSheet(incidentId?: string): Promise<void> {
    if (!incidentId) {
      this.closeIncidentDialogOnly();
      return;
    }
    const incident = await this.getKpiService().getIncidentById(incidentId);
    if (!incident) {
      this.closeIncidentDialogOnly();
      return;
    }
    await this.openIncidentDialog(incident);
  }

  private async openIncidentDialog(incident: Incident): Promise<void> {
    const [shellMeta, bundle] = await Promise.all([
      this.getKpiService().getShellMetadata(),
      this.getResourceBundle()
    ]);

    const category = shellMeta.categories[incident.severity];
    const audienceLabel = shellMeta.audiences[incident.audience];
    const sheetData: IncidentSheetViewModel = {
      id: incident.id,
      kubId: incident.kubId,
      severityTitle: category.title,
      metaLine: bundle.getText("sheetMeta", [formatDateFull(incident.occurredAt), audienceLabel]) ?? "",
      title: incident.title,
      description: incident.description,
      org: incident.org,
      contractor: incident.contractor ?? "",
      hasContractor: Boolean(incident.contractor),
      place: incident.place,
      hasInvestigation: incident.hasInvestigation,
      actionButtonText:
        (incident.hasInvestigation
          ? bundle.getText("sheetOpenInvestigation")
          : bundle.getText("sheetOpenCard")) ?? ""
    };

    if (!this.incidentDialogModel) {
      this.incidentDialogModel = new JSONModel(sheetData);
    } else {
      this.incidentDialogModel.setData(sheetData, false);
    }

    if (!this.incidentDialog) {
      this.incidentDialog = (await this.loadXmlFragment(
        "pbiot.kpi.view.fragment.IncidentSheet"
      )) as Dialog;
      this.incidentDialog.setModel(this.incidentDialogModel, "incident");
    }

    if (!this.incidentDialog.isOpen()) {
      this.incidentDialog.open();
    }
  }

  private closeIncidentDialogOnly(): void {
    if (this.incidentDialog?.isOpen()) {
      this.incidentDialog.close();
    }
  }

  public onCloseIncidentSheet(): void {
    this.closeIncidentDialogOnly();
    this.navigateToSlice({ incidentId: null }, true);
  }

  public async onOpenKubExternal(): Promise<void> {
    const data = this.incidentDialogModel?.getData() as IncidentSheetViewModel | undefined;
    if (!data) {
      return;
    }
    const baseUrl = this.getAppState().kubBaseUrl.trim();
    if (baseUrl) {
      const targetUrl = `${baseUrl.replace(/\/+$/, "")}/${encodeURIComponent(data.kubId)}`;
      window.open(targetUrl, "_blank", "noopener,noreferrer");
      return;
    }
    const bundle = await this.getResourceBundle();
    const msg = bundle.getText("sheetKubRedirectMock", [data.kubId]) ?? data.kubId;
    MessageToast.show(msg);
  }

  public override onExit(): void {
    if (this.incidentDialog) {
      this.incidentDialog.destroy();
      this.incidentDialog = null;
    }
  }
}
