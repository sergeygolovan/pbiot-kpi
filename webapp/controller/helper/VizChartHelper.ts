import type VizFrame from "sap/viz/ui5/controls/VizFrame";
import Format from "sap/viz/ui5/api/env/Format";
import ChartFormatter from "sap/viz/ui5/format/ChartFormatter";
import type Event from "sap/ui/base/Event";
import type { RateMetric, RateSeriesItem } from "../../domain/types";

const COLOR_SELECTED = "#1B3F73";
const COLOR_DEFAULT = "#5BA3D9";
const FORMAT_FIFR = "pbiot_fifr_3";
const FORMAT_LTIFR = "pbiot_ltifr_2";

interface SapChartFormatter {
  registerCustomFormatter(pattern: string, formatter: (value: number) => string): void;
}

let isFormatterRegistered = false;

function ensureChartFormatter(): void {
  if (isFormatterRegistered) {
    return;
  }
  const chartFormatter = ChartFormatter.getInstance() as unknown as SapChartFormatter;
  chartFormatter.registerCustomFormatter(FORMAT_FIFR, (value: number) =>
    Number(value).toLocaleString("ru-RU", {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3
    })
  );
  chartFormatter.registerCustomFormatter(FORMAT_LTIFR, (value: number) =>
    Number(value).toLocaleString("ru-RU", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  );
  Format.numericFormatter(chartFormatter as unknown as () => void);
  isFormatterRegistered = true;
}

/**
 * Единая конфигурация штатного sap.viz.ui5.controls.VizFrame (SRP / DRY).
 * Переиспользуется на экране FIFR и в модальной шторке RateChartSheet со «Сводки».
 */
export function configureRateVizFrame(
  vizFrame: VizFrame,
  points: readonly RateSeriesItem[],
  metric: RateMetric,
  selectedYear: number | null
): void {
  ensureChartFormatter();

  const selectedPoint = points.find((item) => item.year === selectedYear);
  const selectedAxisLabel = selectedPoint?.axisLabel ?? null;
  const maxVal = Math.max(...points.map((p) => p.value), 0.01);
  const formatKey = metric === "fifr" ? FORMAT_FIFR : FORMAT_LTIFR;

  const rules = selectedAxisLabel
    ? [
        {
          dataContext: { Период: selectedAxisLabel },
          properties: { color: COLOR_SELECTED },
          displayName: selectedAxisLabel
        }
      ]
    : [];

  vizFrame.setVizProperties({
    interaction: {
      selectability: {
        mode: "SINGLE"
      },
      hover: {
        color: "darken"
      }
    },
    title: {
      visible: false
    },
    legend: {
      visible: false
    },
    tooltip: {
      visible: true,
      formatString: formatKey
    },
    plotArea: {
      background: {
        color: "transparent"
      },
      colorPalette: [COLOR_DEFAULT],
      dataPointStyle: {
        rules,
        others: {
          properties: {
            color: COLOR_DEFAULT
          }
        }
      },
      dataPointSize: {
        min: 18,
        max: 28
      },
      dataLabel: {
        visible: false
      },
      gridline: {
        visible: true,
        color: "#eceef2",
        size: 1
      },
      primaryScale: {
        fixedRange: true,
        minValue: 0,
        maxValue: Number((maxVal * 1.12).toFixed(3))
      }
    },
    categoryAxis: {
      title: {
        visible: false
      },
      axisLine: {
        visible: false
      },
      axisTick: {
        visible: false
      },
      label: {
        style: {
          color: "#6b6b6b",
          fontSize: "11px"
        }
      }
    },
    valueAxis: {
      title: {
        visible: false
      },
      axisLine: {
        visible: false
      },
      label: {
        formatString: formatKey,
        style: {
          color: "#6b6b6b",
          fontSize: "10px"
        }
      }
    }
  });
}

interface VizSelectDataPoint {
  data?: Record<string, unknown>;
}

/**
 * Извлекает год выбранного столбца из события selectData контрола VizFrame.
 */
export function extractSelectedYearFromVizEvent(
  event: Event,
  points: readonly RateSeriesItem[]
): number | null {
  const rawData = event.getParameter("data" as never) as VizSelectDataPoint[] | undefined;
  const firstPoint = rawData?.[0]?.data;
  if (!firstPoint) {
    return null;
  }
  const axisLabel = String(firstPoint["Период"] ?? "");
  const matched = points.find((item) => item.axisLabel === axisLabel);
  return matched ? matched.year : null;
}
