import {readFileSync, writeFileSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const indexPath = join(root, "dist", "index.html");
const sapui5Version = "1.148.13";
const bootstrapSrc = `https://ui5.sap.com/${sapui5Version}/resources/sap-ui-core.js`;
const localBootstrap = 'src="resources/sap-ui-core.js"';

const html = readFileSync(indexPath, "utf8");
if (!html.includes(localBootstrap)) {
	throw new Error("В dist/index.html не найден локальный загрузчик SAPUI5.");
}

const pagesHtml = html
	.replace(localBootstrap, `src="${bootstrapSrc}"`)
	.replace('data-sap-ui-theme="sap_fiori_3"', 'data-sap-ui-theme="sap_horizon"');
writeFileSync(indexPath, pagesHtml);
writeFileSync(join(root, "dist", ".nojekyll"), "");
