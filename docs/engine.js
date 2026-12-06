// Námořní bitva: rozestavení, šachovnice a náhodná střelba.
// Klasický skript, ať stránka funguje z file://.
(function (root) {
  var FLEETS = {
    bez: [4, 3, 3, 2, 2],
    s: [4, 3, 3, 2, 2, 1, 1, 1, 1]
  };

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function key(x, y) {
    return x + "," + y;
  }

  function inBoard(x, y) {
    return x >= 0 && x < 10 && y >= 0 && y < 10;
  }

  function pick(rng, list) {
    return list[Math.floor(rng() * list.length)];
  }

  function positionsFor(length, blocked) {
    var out = [];
    var orient, x, y, i, cells, ok, cx, cy;
    for (orient = 0; orient < 2; orient++) {
      for (y = 0; y < 10; y++) {
        for (x = 0; x < 10; x++) {
          cells = [];
          ok = true;
          for (i = 0; i < length; i++) {
            cx = x + (orient === 0 ? i : 0);
            cy = y + (orient === 0 ? 0 : i);
            if (!inBoard(cx, cy) || blocked.has(key(cx, cy))) {
              ok = false;
              break;
            }
            cells.push([cx, cy]);
          }
          if (ok) out.push(cells);
        }
      }
    }
    return out;
  }

  function place(rng, lengths) {
    var descending = lengths.slice().sort(function (a, b) {
      return b - a;
    });
    var attempt, blocked, ships, li, opts, ship, i, x, y, dx, dy, nx, ny;
    for (attempt = 0; attempt < 400; attempt++) {
      blocked = new Set();
      ships = [];
      for (li = 0; li < descending.length; li++) {
        opts = positionsFor(descending[li], blocked);
        if (opts.length === 0) {
          ships = null;
          break;
        }
        ship = pick(rng, opts);
        ships.push(ship);
        for (i = 0; i < ship.length; i++) {
          x = ship[i][0];
          y = ship[i][1];
          for (dx = -1; dx <= 1; dx++) {
            for (dy = -1; dy <= 1; dy++) {
              nx = x + dx;
              ny = y + dy;
              if (inBoard(nx, ny)) blocked.add(key(nx, ny));
            }
          }
        }
      }
      if (ships) return ships;
    }
    return null;
  }

  function shipIndexAt(ships, x, y) {
    var k = key(x, y);
    var s, i;
    for (s = 0; s < ships.length; s++) {
      for (i = 0; i < ships[s].length; i++) {
        if (key(ships[s][i][0], ships[s][i][1]) === k) return s;
      }
    }
    return -1;
  }

  function fromShips(ships) {
    return {
      lengths: ships.map(function (s) {
        return s.length;
      }),
      ships: ships,
      hits: ships.map(function () {
        return new Set();
      }),
      sunk: ships.map(function () {
        return false;
      }),
      shot: new Set(),
      blocked: new Set(),
      shots: 0,
      last: null,
      over: false
    };
  }

  function create(lengths, rng) {
    var ships = place(rng, lengths);
    if (!ships) return null;
    return fromShips(ships);
  }

  function remainingLong(game) {
    var i;
    for (i = 0; i < game.ships.length; i++) {
      if (!game.sunk[i] && game.ships[i].length >= 2) return true;
    }
    return false;
  }

  function activeIndex(game) {
    var i;
    for (i = 0; i < game.ships.length; i++) {
      if (!game.sunk[i] && game.hits[i].size > 0) return i;
    }
    return -1;
  }

  function huntCells(game, strategy) {
    var parity = strategy === "checker" && remainingLong(game);
    var cells = [];
    var y, x, k;
    for (y = 0; y < 10; y++) {
      for (x = 0; x < 10; x++) {
        k = key(x, y);
        if (game.shot.has(k) || game.blocked.has(k)) continue;
        if (parity && (x + y) % 2 !== 0) continue;
        cells.push([x, y]);
      }
    }
    return cells;
  }

  function extendCells(game, index) {
    var ship = game.ships[index];
    var hit = [];
    var i, x, y, horizontal, min, max, fixed, cands, nx, ny, k;
    for (i = 0; i < ship.length; i++) {
      k = key(ship[i][0], ship[i][1]);
      if (game.hits[index].has(k)) hit.push(ship[i]);
    }
    cands = [];
    function add(cx, cy) {
      if (!inBoard(cx, cy)) return;
      var ck = key(cx, cy);
      if (game.shot.has(ck) || game.blocked.has(ck)) return;
      cands.push([cx, cy]);
    }
    if (hit.length <= 1) {
      x = hit[0][0];
      y = hit[0][1];
      add(x + 1, y);
      add(x - 1, y);
      add(x, y + 1);
      add(x, y - 1);
      return cands;
    }
    horizontal = hit[0][1] === hit[1][1];
    if (horizontal) {
      fixed = hit[0][1];
      min = hit[0][0];
      max = hit[0][0];
      for (i = 1; i < hit.length; i++) {
        if (hit[i][0] < min) min = hit[i][0];
        if (hit[i][0] > max) max = hit[i][0];
      }
      add(min - 1, fixed);
      add(max + 1, fixed);
    } else {
      fixed = hit[0][0];
      min = hit[0][1];
      max = hit[0][1];
      for (i = 1; i < hit.length; i++) {
        if (hit[i][1] < min) min = hit[i][1];
        if (hit[i][1] > max) max = hit[i][1];
      }
      add(fixed, min - 1);
      add(fixed, max + 1);
    }
    return cands;
  }

  function choose(game, strategy, rng) {
    var active = activeIndex(game);
    var cells = active >= 0 ? extendCells(game, active) : huntCells(game, strategy);
    if (cells.length === 0) return null;
    return pick(rng, cells);
  }

  function markHalo(game, index) {
    var ship = game.ships[index];
    var mine = new Set();
    var i, x, y, dx, dy, nx, ny, nk, owner;
    for (i = 0; i < ship.length; i++) mine.add(key(ship[i][0], ship[i][1]));
    for (i = 0; i < ship.length; i++) {
      x = ship[i][0];
      y = ship[i][1];
      for (dx = -1; dx <= 1; dx++) {
        for (dy = -1; dy <= 1; dy++) {
          nx = x + dx;
          ny = y + dy;
          if (!inBoard(nx, ny)) continue;
          nk = key(nx, ny);
          if (mine.has(nk) || game.shot.has(nk)) continue;
          owner = shipIndexAt(game.ships, nx, ny);
          if (owner >= 0) throw new Error("okolí potopené lodě sahá na jinou loď");
          game.blocked.add(nk);
        }
      }
    }
  }

  function fire(game, x, y) {
    var k = key(x, y);
    if (!inBoard(x, y)) throw new Error("mimo pole");
    if (game.shot.has(k) || game.blocked.has(k) || game.over) return null;
    game.shot.add(k);
    game.shots += 1;
    var index = shipIndexAt(game.ships, x, y);
    var result = "miss";
    if (index >= 0) {
      game.hits[index].add(k);
      if (game.hits[index].size === game.ships[index].length) {
        game.sunk[index] = true;
        markHalo(game, index);
        result = "sunk";
      } else {
        result = "hit";
      }
    }
    game.last = { x: x, y: y, result: result };
    game.over = game.sunk.every(function (s) {
      return s;
    });
    return result;
  }

  function play(ships, strategy, rng) {
    var game = {
      lengths: ships.map(function (s) {
        return s.length;
      }),
      ships: ships,
      hits: ships.map(function () {
        return new Set();
      }),
      sunk: ships.map(function () {
        return false;
      }),
      shot: new Set(),
      blocked: new Set(),
      shots: 0,
      last: null,
      over: false
    };
    var guard = 0;
    var cell, result;
    while (!game.over) {
      cell = choose(game, strategy, rng);
      if (!cell) throw new Error("strategie nemá kam střílet");
      result = fire(game, cell[0], cell[1]);
      if (result === null) throw new Error("strategie střílí na zakázané pole");
      guard += 1;
      if (guard > 100) throw new Error("hra neskončila do sta ran");
    }
    return game.shots;
  }

  function cellView(game, x, y) {
    var k = key(x, y);
    var index = shipIndexAt(game.ships, x, y);
    if (index >= 0 && game.sunk[index]) {
      var ship = game.ships[index];
      var horizontal = ship.length === 1 || ship[0][1] === ship[1][1];
      return ship.length === 1 ? "sunk-one" : horizontal ? "sunk-h" : "sunk-v";
    }
    if (index >= 0 && game.hits[index].has(k)) return "hit";
    if (game.shot.has(k)) return "miss";
    if (game.blocked.has(k)) return "ruled";
    return "unknown";
  }

  root.Lode = {
    FLEETS: FLEETS,
    mulberry32: mulberry32,
    place: place,
    create: create,
    fromShips: fromShips,
    choose: choose,
    fire: fire,
    play: play,
    cellView: cellView,
    key: key
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
