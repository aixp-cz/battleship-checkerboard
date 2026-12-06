import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(dir, "..");
const code = fs.readFileSync(path.join(root, "docs/engine.js"), "utf8");
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const Lode = sandbox.Lode;

const N = 20000;
const SEED = 20261206;

function stats(xs) {
  const n = xs.length;
  let sum = 0;
  let sum2 = 0;
  for (const x of xs) {
    sum += x;
    sum2 += x * x;
  }
  const mean = sum / n;
  const variance = sum2 / n - mean * mean;
  const sd = Math.sqrt(Math.max(0, variance));
  const sorted = xs.slice().sort((a, b) => a - b);
  return {
    n,
    mean,
    sd,
    se: sd / Math.sqrt(n),
    median: sorted[Math.floor(n / 2)]
  };
}

const out = { n: N, seed: SEED, fleets: {} };

for (const name of ["bez", "s"]) {
  const checker = [];
  const random = [];
  const save = [];
  let better = 0;
  let tie = 0;
  let worse = 0;
  const lengths = Lode.FLEETS[name];
  for (let i = 0; i < N; i++) {
    const ships = Lode.place(Lode.mulberry32(SEED + i * 3), lengths);
    if (!ships) throw new Error("rozestavení " + name + " " + i);
    const c = Lode.play(ships, "checker", Lode.mulberry32(SEED + i * 3 + 1));
    const r = Lode.play(ships, "random", Lode.mulberry32(SEED + i * 3 + 2));
    checker.push(c);
    random.push(r);
    save.push(r - c);
    if (c < r) better += 1;
    else if (c === r) tie += 1;
    else worse += 1;
  }
  out.fleets[name] = {
    lengths,
    checker: stats(checker),
    random: stats(random),
    save: stats(save),
    better,
    tie,
    worse
  };
  const f = out.fleets[name];
  console.log(
    name,
    "šachovnice",
    f.checker.mean.toFixed(2),
    "náhodná",
    f.random.mean.toFixed(2),
    "úspora",
    f.save.mean.toFixed(2),
    "±",
    f.save.se.toFixed(3),
    "lepší/stejně/horší",
    better,
    tie,
    worse
  );
}

const file =
  "globalThis.LODE_RESULTS = " + JSON.stringify(out) + ";\n";
fs.writeFileSync(path.join(root, "docs/results.js"), file);
console.log("zapsáno docs/results.js");
