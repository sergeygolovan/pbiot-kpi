import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DEMO_BUNDLE_URL =
  "https://ansellx100-boop.github.io/kub-statistika-demo/assets/index-CynJNDqP.js?v=202609111037";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(__dirname, "../webapp/localService/mockdata");

function extractBalanced(source, startMarker, openChar, closeChar) {
  const idx = source.indexOf(startMarker);
  if (idx < 0) {
    throw new Error(`Marker not found in prototype bundle: ${startMarker}`);
  }
  const openIdx = source.indexOf(openChar, idx + startMarker.length - 1);
  if (openIdx < 0) {
    throw new Error(`Opening "${openChar}" not found after ${startMarker}`);
  }
  let depth = 0;
  let inString = false;
  let quote = "";
  let escaped = false;
  for (let i = openIdx; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === quote) {
        inString = false;
      }
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      inString = true;
      quote = ch;
    } else if (ch === openChar) {
      depth++;
    } else if (ch === closeChar) {
      depth--;
      if (depth === 0) {
        return source.slice(openIdx, i + 1);
      }
    }
  }
  throw new Error(`Unbalanced ${openChar}${closeChar} for ${startMarker}`);
}

function evalLiteral(expr) {
  return Function(`"use strict"; return (${expr});`)();
}

function extractStringConst(source, name) {
  const re = new RegExp(`(?:const\\s+|,)${name}="((?:\\\\.|[^"\\\\])*)"`);
  const match = source.match(re);
  if (!match) {
    throw new Error(`String constant not found: ${name}`);
  }
  return JSON.parse(`"${match[1]}"`);
}

function fixBrokenUtf8(text) {
  return typeof text === "string"
    ? text.replace(/повр\uFFFD+дил/g, "повредил")
    : text;
}

async function main() {
  const response = await fetch(DEMO_BUNDLE_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch prototype bundle: ${response.status} ${response.statusText}`);
  }
  const bundle = await response.text();

  const categories = evalLiteral(extractBalanced(bundle, "const Qn=", "{", "}"));
  const audiences = evalLiteral(extractBalanced(bundle, ",Vn=", "{", "}"));
  const periods = evalLiteral(extractBalanced(bundle, ",dm=", "{", "}"));
  const filterLabels = evalLiteral(extractBalanced(bundle, "const hm=", "{", "}"));
  const filterShortLabels = evalLiteral(extractBalanced(bundle, ",T2=", "{", "}"));

  const updatedAtLabel = extractStringConst(bundle, "O2");
  const ytdRangeLabel = extractStringConst(bundle, "N2");
  const dayRangeLabel = extractStringConst(bundle, "R2");
  const verifiedRangeLabel = extractStringConst(bundle, "x2");

  const companyDay = evalLiteral(extractBalanced(bundle, ",z2=", "{", "}"));
  const companyYtd = evalLiteral(extractBalanced(bundle, ",C2=", "{", "}"));
  const companyYtdPrior = evalLiteral(extractBalanced(bundle, ",j2=", "{", "}"));
  const contractorsDay = evalLiteral(extractBalanced(bundle, ",U2=", "{", "}"));
  const contractorsYtd = evalLiteral(extractBalanced(bundle, ",M2=", "{", "}"));
  const contractorsYtdPrior = evalLiteral(extractBalanced(bundle, ",D2=", "{", "}"));
  const companyM7 = evalLiteral(extractBalanced(bundle, ",B2=", "{", "}"));
  const companyM7Prior = evalLiteral(extractBalanced(bundle, ",H2=", "{", "}"));
  const contractorsM7 = evalLiteral(extractBalanced(bundle, ",Y2=", "{", "}"));
  const contractorsM7Prior = evalLiteral(extractBalanced(bundle, ",L2=", "{", "}"));

  const companyYears = evalLiteral(extractBalanced(bundle, ",q2=", "[", "]"));
  const contractorsYears = evalLiteral(extractBalanced(bundle, ",G2=", "[", "]"));
  const contractorHours = evalLiteral(extractBalanced(bundle, ",X2=", "[", "]"));
  const companyInsights = evalLiteral(extractBalanced(bundle, "const J2=", "[", "]"));
  const rawIncidents = evalLiteral(extractBalanced(bundle, ",us=", "[", "]"));

  const quotePrimary = extractStringConst(bundle, "W2");
  const quoteSecondary = extractStringConst(bundle, "k2");

  const metadata = {
    sourceSystem: "АС КУБ",
    updatedAtIso: "2026-09-09T08:00:00+03:00",
    updatedAtLabel,
    periodRanges: {
      day: dayRangeLabel,
      ytd: ytdRangeLabel,
      verified: verifiedRangeLabel
    },
    audiences,
    periods: {
      day: periods.day,
      ytd: periods.ytd,
      verified: periods.m7
    },
    categories,
    filterLabels,
    filterShortLabels,
    pyramidQuotes: [quotePrimary, quoteSecondary],
    companyFifrInsight: companyInsights[0]
  };

  const zeroCounts = { fatal: 0, severe: 0, light: 0, micro: 0, vpp: 0 };

  const aggregates = {
    company: {
      day: { counts: companyDay, prior: zeroCounts },
      ytd: { counts: companyYtd, prior: companyYtdPrior },
      verified: { counts: companyM7, prior: companyM7Prior }
    },
    contractors: {
      day: { counts: contractorsDay, prior: zeroCounts },
      ytd: { counts: contractorsYtd, prior: contractorsYtdPrior },
      verified: { counts: contractorsM7, prior: contractorsM7Prior }
    }
  };

  const rates = {
    company: {
      current: { fifr: 0.03, ltifr: 0.92 },
      prior: { fifr: 0.06, ltifr: 0.97 },
      yearly: companyYears,
      hours: []
    },
    contractors: {
      current: { fifr: 0.042, ltifr: 0.63, hoursMln: 23 },
      prior: { fifr: 0.034, ltifr: 0.65, hoursMln: 29 },
      yearly: contractorsYears,
      hours: contractorHours
    }
  };

  const incidents = rawIncidents.map((item) => ({
    id: item.id,
    kubId: item.kubId,
    occurredAt: item.occurredAt,
    severity: item.severity,
    isVpp: item.severity === "vpp",
    audience: item.audience,
    org: fixBrokenUtf8(item.org),
    contractor: item.contractor ? fixBrokenUtf8(item.contractor) : null,
    title: fixBrokenUtf8(item.title),
    description: fixBrokenUtf8(item.description),
    place: fixBrokenUtf8(item.place),
    hasInvestigation: Boolean(item.hasInvestigation)
  }));

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(resolve(OUT_DIR, "metadata.json"), `${JSON.stringify(metadata, null, 2)}\n`, "utf8");
  writeFileSync(resolve(OUT_DIR, "aggregates.json"), `${JSON.stringify(aggregates, null, 2)}\n`, "utf8");
  writeFileSync(resolve(OUT_DIR, "rates.json"), `${JSON.stringify(rates, null, 2)}\n`, "utf8");
  writeFileSync(resolve(OUT_DIR, "incidents.json"), `${JSON.stringify(incidents, null, 2)}\n`, "utf8");

  console.log(
    `Extracted prototype mock data to ${OUT_DIR}: ${incidents.length} incidents, ` +
      `${companyYears.length} company years, ${contractorsYears.length} contractor years.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
