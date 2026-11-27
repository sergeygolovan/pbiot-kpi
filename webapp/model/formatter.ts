export function formatInt(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return value.toLocaleString("ru-RU");
}

export function formatRate(value: number | null | undefined, decimals = 3): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return value.toLocaleString("ru-RU", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

export function formatDateShort(isoDateTime: string | null | undefined): string {
  if (!isoDateTime) {
    return "";
  }
  const [datePart, timePart = "00:00"] = isoDateTime.split("T");
  const [, month = "", day = ""] = datePart.split("-");
  return `${day}.${month} ${timePart.slice(0, 5)}`;
}

export function formatDateFull(isoDateTime: string | null | undefined): string {
  if (!isoDateTime) {
    return "";
  }
  const [datePart, timePart = "00:00"] = isoDateTime.split("T");
  const [year = "", month = "", day = ""] = datePart.split("-");
  return `${day}.${month}.${year} ${timePart.slice(0, 5)}`;
}

const formatter = {
  formatInt,
  formatRate,
  formatDateShort,
  formatDateFull,

  formatRowKind(isTotal: boolean): string {
    return isTotal ? "total" : "regular";
  },

  formatSelectedFlag(selected: boolean): string {
    return selected ? "true" : "false";
  },

  formatGridItemType(interactive: boolean): "Active" | "Inactive" {
    return interactive ? "Active" : "Inactive";
  },

  formatCardVariant(variant: string): string {
    return variant === "rate" ? "rate" : "hero";
  },

  formatHoursLine(year: number, hoursMln: number): string {
    return `${year} ~ ${formatInt(hoursMln)} млн ч.`;
  },

  formatKicker(audienceLabel: string, periodLabel: string): string {
    if (!audienceLabel) {
      return "";
    }
    return periodLabel ? `${audienceLabel} · ${periodLabel}` : audienceLabel;
  },

  formatPyramidCaption(kFactor: number): string {
    const k = Math.max(1, Number(kFactor) || 1);
    return (
      `Красный пунктир — ориентир при наших смертельных ` +
      `(${formatInt(k)} : ${formatInt(30 * k)} : ${formatInt(300 * k)} : ${formatInt(3000 * k)}, K = ${formatInt(k)}). ` +
      `Заливка — факт АС КУБ: лёгкие и микротравмы почти не наполняют основание.`
    );
  },

  formatPyramidBenchmarkTitle(kFactor: number): string {
    const k = Math.max(1, Number(kFactor) || 1);
    return `Ориентир по Хайнриху (K = ${formatInt(k)})`;
  },

  formatSummaryCompareNote(period: string, verifiedMonths: number): string {
    if (period === "verified") {
      return `2025 — те же ${verifiedMonths} месяцев. 2024 и 2023 — календарные годы. «ср. 3г.» — среднее этих трёх колонок.`;
    }
    return "2025 — тот же период с начала года. 2024 и 2023 — календарные годы. «ср. 3г.» — среднее 2023–2025.";
  },

  formatHeaderSubtitle(updatedAtLabel: string): string {
    return updatedAtLabel ? `НС и ВПП · ${updatedAtLabel}` : "НС и ВПП";
  },

  formatVerifiedPeriodLabel(verifiedMonths: number): string {
    return `${verifiedMonths || 7} месяцев`;
  }
};

export default formatter;
