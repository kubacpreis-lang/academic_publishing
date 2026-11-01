import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";
const read=p=>fs.readFileSync(p,"utf8");
test("original PDF and all 13 figures are present",()=>{assert.ok(fs.statSync("public/original-paper.pdf").size>1_000_000);for(let i=1;i<=13;i++)assert.ok(fs.statSync(`public/figures/figure-${i}.png`).size>10_000)});
test("content preserves verified paper identity",()=>{const s=read("src/content/paper.ts");assert.match(s,/10\.1016\/j\.matdes\.2025\.113733/);assert.match(s,/Jakub Preis/);assert.match(s,/12\.7% lower microhardness/)});
