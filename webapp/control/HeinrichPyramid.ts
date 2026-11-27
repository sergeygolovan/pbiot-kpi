import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";
import type { PyramidTierItem } from "../domain/types";

const SVG_W = 240;
const SVG_H = 248;
const CENTER_X = 120;
const TOP_Y = 10;
const BOTTOM_Y = 236;
const HALF_BASE = 108;

function getHorizontalSpan(widthRatio: number): { left: number; right: number } {
  const half = HALF_BASE * widthRatio;
  return { left: CENTER_X - half, right: CENTER_X + half };
}

function buildTrapezoidPoints(
  topRatio: number,
  bottomRatio: number,
  yTop: number,
  yBottom: number
): string {
  const top = getHorizontalSpan(topRatio);
  const bottom = getHorizontalSpan(bottomRatio);
  return `${top.left},${yTop} ${top.right},${yTop} ${bottom.right},${yBottom} ${bottom.left},${yBottom}`;
}

function computeTierWidths(tiers: readonly PyramidTierItem[], showContour: boolean): number[] {
  const count = tiers.length;
  if (count === 0) {
    return [];
  }
  return tiers.map((tier, index) => {
    const idealWidth = (index + 1) / count;
    if (!showContour) {
      return idealWidth;
    }
    const ratio = tier.value / Math.max(tier.benchmark || 1, 1);
    const clamped = Math.min(1, Math.max(0.03, ratio));
    return idealWidth * clamped;
  });
}

/**
 * Кастомный контрол пирамиды Хайнриха (apiVersion: 2, семантический SVG).
 * Единственный кастомный контрол в приложении — в стандартных библиотеках SAPUI5
 * отсутствует пирамидальная диаграмма с наложением фактических трапеций на пунктирный ориентир.
 *
 * @namespace pbiot.kpi.control
 */
export default class HeinrichPyramid extends Control {
  // The following three lines were generated and should remain as-is to make TypeScript aware of the constructor signatures
  constructor(idOrSettings?: string | $HeinrichPyramidSettings);
  constructor(id?: string, settings?: $HeinrichPyramidSettings);
  constructor(id?: string, settings?: $HeinrichPyramidSettings) {
    super(id, settings);
  }

  static readonly metadata: MetadataOptions = {
    properties: {
      title: { type: "string", defaultValue: "" },
      tiers: { type: "object[]", defaultValue: [] },
      showContour: { type: "boolean", defaultValue: false },
      interactive: { type: "boolean", defaultValue: false },
      selectedTier: { type: "string", defaultValue: "" }
    },
    events: {
      selectTier: {
        parameters: {
          tierKey: { type: "string" }
        }
      }
    }
  };

  static readonly renderer = {
    apiVersion: 2,
    render(rm: RenderManager, control: HeinrichPyramid): void {
      const title = control.getTitle();
      const tiers = (control.getTiers() as PyramidTierItem[] | undefined) ?? [];
      const showContour = control.getShowContour();
      const interactive = control.getInteractive();
      const selectedTier = control.getSelectedTier();

      const widths = computeTierWidths(tiers, showContour);
      const tierCount = tiers.length || 4;
      const totalHeight = BOTTOM_Y - TOP_Y;
      const tierHeight = totalHeight / tierCount;
      const contourPoints = `${CENTER_X},${TOP_Y} ${CENTER_X + HALF_BASE},${BOTTOM_Y} ${CENTER_X - HALF_BASE},${BOTTOM_Y}`;

      rm.openStart("section", control);
      rm.class("pbiotPyramidCard");
      rm.openEnd();

      if (title) {
        rm.openStart("h3");
        rm.class("pbiotPyramidTitle");
        rm.openEnd();
        rm.text(title);
        rm.close("h3");
      }

      rm.openStart("div");
      rm.class("pbiotPyramidFigure");
      rm.openEnd();

      // Семантический SVG-график пирамиды
      rm.openStart("svg", `${control.getId()}-svg`);
      rm.class("pbiotPyramidSvg");
      rm.attr("viewBox", `0 0 ${SVG_W} ${SVG_H}`);
      rm.attr("role", "img");
      rm.attr("aria-label", title || "Пирамида Хайнриха");
      rm.openEnd();

      if (showContour) {
        rm.openStart("polygon");
        rm.attr("points", contourPoints);
        rm.attr("fill", "#c23b3b");
        rm.attr("fill-opacity", "0.06");
        rm.openEnd();
        rm.close("polygon");
      }

      tiers.forEach((tier, index) => {
        const topRatio = index === 0 ? 0 : widths[index - 1];
        const bottomRatio = widths[index];
        const yTop = TOP_Y + index * tierHeight;
        const yBottom = TOP_Y + (index + 1) * tierHeight;
        const yMid = (yTop + yBottom) / 2;
        const fitsInside = bottomRatio >= 0.16;
        const midRatio = (topRatio + bottomRatio) / 2;
        const textX = fitsInside
          ? CENTER_X
          : getHorizontalSpan(midRatio).right + 6;

        rm.openStart("g");
        if (interactive) {
          rm.class("pbiotPyramidTierGroup");
          rm.attr("data-tier-key", tier.key);
        }
        rm.openEnd();

        rm.openStart("polygon");
        rm.attr("points", buildTrapezoidPoints(topRatio, bottomRatio, yTop, yBottom));
        rm.attr("fill", tier.color);
        rm.attr("stroke", "#ffffff");
        rm.attr("stroke-width", "1.5");
        rm.openEnd();
        rm.close("polygon");

        rm.openStart("text");
        rm.attr("x", String(textX));
        rm.attr("y", String(yMid + 4));
        rm.attr("text-anchor", fitsInside ? "middle" : "start");
        rm.attr("fill", fitsInside ? "#ffffff" : "#1b3f73");
        rm.attr("font-size", index === 0 ? "12" : "13");
        rm.attr("font-weight", "700");
        rm.openEnd();
        rm.text(tier.value.toLocaleString("ru-RU"));
        rm.close("text");

        rm.close("g");
      });

      if (showContour) {
        rm.openStart("polygon");
        rm.attr("points", contourPoints);
        rm.attr("fill", "none");
        rm.attr("stroke", "#c23b3b");
        rm.attr("stroke-width", "2");
        rm.attr("stroke-dasharray", "6 4");
        rm.openEnd();
        rm.close("polygon");
      }

      rm.close("svg");

      // Легенда ярусов справа
      rm.openStart("ul");
      rm.class("pbiotPyramidLegend");
      rm.openEnd();

      tiers.forEach((tier) => {
        const isSelected = interactive && selectedTier === tier.key;

        rm.openStart("li");
        rm.class("pbiotPyramidLegendItem");
        rm.openEnd();

        if (interactive) {
          rm.openStart("button");
          rm.attr("type", "button");
          rm.class("pbiotPyramidLegendBtn");
          if (isSelected) {
            rm.class("pbiotPyramidLegendBtnSelected");
          }
          rm.attr("data-tier-key", tier.key);
          rm.attr("aria-pressed", isSelected ? "true" : "false");
          rm.openEnd();
        } else {
          rm.openStart("div");
          rm.class("pbiotPyramidLegendStatic");
          rm.openEnd();
        }

        rm.openStart("span");
        rm.class("pbiotCategoryDot");
        rm.style("background-color", tier.color);
        rm.openEnd();
        rm.close("span");

        rm.openStart("span");
        rm.class("pbiotPyramidLegendText");
        rm.openEnd();

        rm.openStart("span");
        rm.class("pbiotPyramidLegendLabel");
        rm.openEnd();
        rm.text(tier.title);
        rm.close("span");

        rm.openStart("strong");
        rm.class("pbiotPyramidLegendValue");
        rm.openEnd();
        rm.text(tier.value.toLocaleString("ru-RU"));
        rm.close("strong");

        rm.close("span");
        rm.close(interactive ? "button" : "div");
        rm.close("li");
      });

      rm.close("ul");
      rm.close("div");
      rm.close("section");
    }
  };

  public onclick(event: jQuery.Event): void {
    if (!this.getInteractive()) {
      return;
    }
    const target = event.target as Element | null;
    const holder = target?.closest("[data-tier-key]");
    const tierKey = holder?.getAttribute("data-tier-key");
    if (tierKey) {
      this.fireSelectTier({ tierKey });
    }
  }
}
