import fs from "node:fs";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dir = path.dirname(fileURLToPath(import.meta.url));
const code = fs.readFileSync(path.join(dir, "../docs/engine.js"), "utf8");
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const Lode = sandbox.Lode;
if (!Lode) throw new Error("engine se nenačetl");

let failed = 0;
function check(name, cond) {
  if (!cond) {
    failed += 1;
    console.error("FAIL", name);
  }
}

const zero = () => 0;

const a = Lode.play([[[0, 0], [1, 0]]], "checker", zero);
check("loď na sudém poli, dvě rány", a === 2);

const b = Lode.play([[[1, 0], [2, 0]]], "checker", zero);
check("loď začíná na lichém poli, čtyři rány", b === 4);

const c = Lode.play([[[1, 0]]], "checker", zero);
check("sama jednička se nehledá šachovnicí", c === 2);

const d = Lode.play(
  [
    [
      [8, 9],
      [9, 9]
    ],
    [[1, 0]]
  ],
  "checker",
  zero
);
check("lichá jednička počká, až dojde sudá šachovnice", d === 52);

const game = Lode.create([2], () => 0);
// create uses random placement; build a manual game through play's invariant via a tiny replay
const manual = {
  lengths: [2],
  ships: [[[0, 0], [1, 0]]],
  hits: [new Set()],
  sunk: [false],
  shot: new Set(),
  blocked: new Set(),
  shots: 0,
  last: null,
  over: false
};
check("první rána", Lode.fire(manual, 0, 0) === "hit");
check("potopeno", Lode.fire(manual, 1, 0) === "sunk");
check("dvě rány", manual.shots === 2);
const ruled = ["0,1", "1,1", "2,0", "2,1"].filter((k) => manual.blocked.has(k));
check("čtyři vyškrtnutá pole", ruled.length === 4);
check("vyškrtnuté pole není rána", Lode.fire(manual, 2, 0) === null && manual.shots === 2);

function touches(ships) {
  const cells = [];
  for (const ship of ships) for (const [x, y] of ship) cells.push([x, y]);
  for (let i = 0; i < cells.length; i++) {
    for (let j = i + 1; j < cells.length; j++) {
      const same = cells[i][0] === cells[j][0] && cells[i][1] === cells[j][1];
      const near = Math.abs(cells[i][0] - cells[j][0]) <= 1 && Math.abs(cells[i][1] - cells[j][1]) <= 1;
      if (same || near) {
        const shipOf = (c) => ships.findIndex((s) => s.some((p) => p[0] === c[0] && p[1] === c[1]));
        if (shipOf(cells[i]) !== shipOf(cells[j])) return true;
      }
    }
  }
  return false;
}

const rng = Lode.mulberry32(20261206);
let placed = 0;
let nulls = 0;
for (let i = 0; i < 300; i++) {
  for (const name of ["bez", "s"]) {
    const ships = Lode.place(rng, Lode.FLEETS[name]);
    if (!ships) {
      nulls += 1;
      continue;
    }
    placed += 1;
    check("dotek " + name, !touches(ships));
    const lengths = ships.map((s) => s.length).sort((a, b) => b - a);
    const want = Lode.FLEETS[name].slice().sort((a, b) => b - a);
    check("délky " + name, lengths.join() === want.join());
    for (const strategy of ["checker", "random"]) {
      const shots = Lode.play(ships, strategy, Lode.mulberry32(i + 99));
      check("rozsah ran", shots >= want.reduce((s, n) => s + n, 0) && shots <= 100);
    }
  }
}
check("rozestavení se daří", nulls === 0 && placed === 600);

if (failed) {
  console.error(failed + " selhání");
  process.exit(1);
}
console.log("ok", placed, "rozestavení, nulls", nulls);
