import {readFileSync, writeFileSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const indexPath = join(dist, "index.html");
const manifestPath = join(dist, "manifest.json");
const preloadPath = join(dist, "Component-preload.js");
const sapui5Version = "1.71.71";
const bootstrapSrc = `https://ui5.sap.com/${sapui5Version}/resources/sap-ui-core.js`;
const localBootstrap = 'src="resources/sap-ui-core.js"';

function makeManifestCompatible(manifest) {
	const appI18n = manifest["sap.app"]?.i18n;
	if (appI18n && typeof appI18n === "object") {
		manifest["sap.app"].i18n = appI18n.bundleUrl || "i18n/i18n.properties";
	}
	const i18nSettings = manifest["sap.ui5"]?.models?.i18n?.settings;
	if (i18nSettings) {
		delete i18nSettings.supportedLocales;
		delete i18nSettings.fallbackLocale;
	}
	return manifest;
}

const html = readFileSync(indexPath, "utf8");
if (!html.includes(localBootstrap)) {
	throw new Error("В dist/index.html не найден локальный загрузчик SAPUI5.");
}

const pagesHtml = html
	.replace(localBootstrap, `src="${bootstrapSrc}"`)
	.replace('data-sap-ui-theme="sap_horizon"', 'data-sap-ui-theme="sap_fiori_3"');
writeFileSync(indexPath, pagesHtml);

const manifest = makeManifestCompatible(JSON.parse(readFileSync(manifestPath, "utf8")));
const manifestJson = JSON.stringify(manifest);
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, "\t")}\n`);

const preload = readFileSync(preloadPath, "utf8");
const preloadKey = '"pbiot/kpi/manifest.json":';
const keyIndex = preload.indexOf(preloadKey);
if (keyIndex < 0) {
	throw new Error("В Component-preload.js не найден встроенный manifest.json.");
}
const quoteIndex = keyIndex + preloadKey.length;
const quote = preload[quoteIndex];
if (quote !== "'" && quote !== '"') {
	throw new Error("В Component-preload.js неожиданный формат manifest.json.");
}
const valueEnd = preload.indexOf(quote, quoteIndex + 1);
if (valueEnd < 0) {
	throw new Error("В Component-preload.js не закрыто значение manifest.json.");
}
const embeddedManifest = quote === "'"
	? `'${manifestJson.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`
	: JSON.stringify(manifestJson);
const patchedPreload = `${preload.slice(0, quoteIndex)}${embeddedManifest}${preload.slice(valueEnd + 1)}`;
writeFileSync(preloadPath, patchedPreload);
writeFileSync(join(dist, ".nojekyll"), "");
