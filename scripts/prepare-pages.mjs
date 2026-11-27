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

writeFileSync(indexPath, html.replace(localBootstrap, `src="${bootstrapSrc}"`));
writeFileSync(join(root, "dist", ".nojekyll"), "");
