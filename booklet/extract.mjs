// 從 ../trip.html 擷取行程與指南資料（D、FL、HT、JP、BK、CP、DT、GT、PACK）
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const NAMES = ["D", "FL", "HT", "JP", "BK", "CP", "DT", "GT", "PACK", "BUY"];
function grab(src, name) {
  const start = src.indexOf(`const ${name}=`);
  if (start < 0) throw new Error("找不到 " + name);
  let i = src.indexOf("[", start), depth = 0, q = null;
  for (; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === "\\") i++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === "`") q = c;
    else if (c === "[") depth++;
    else if (c === "]" && --depth === 0) break;
  }
  return vm.runInNewContext("(" + src.slice(src.indexOf("[", start), i + 1) + ")");
}
export function extract(file = path.join(here, "..", "trip.html")) {
  const src = fs.readFileSync(file, "utf8");
  return Object.fromEntries(NAMES.map(n => [n, grab(src, n)]));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(extract(), null, 1));
