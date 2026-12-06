(function () {
  var fleet = "bez";
  var seed = 1;
  var game = null;
  var token = 0;

  var grid = document.getElementById("grid");
  var finding = document.getElementById("finding");
  var score = document.getElementById("score");
  var status = document.getElementById("status");
  var numbers = document.getElementById("numbers");
  var method = document.getElementById("method");

  function cz(n, digits) {
    return n.toFixed(digits).replace(".", ",");
  }

  function deal(keepSeed) {
    token += 1;
    if (!keepSeed) seed = (seed + 1) >>> 0;
    game = Lode.create(Lode.FLEETS[fleet], Lode.mulberry32(seed));
    if (!game) {
      status.textContent = "Rozestavení se nepovedlo. Zkusím jiné lodě.";
      seed = (seed + 1) >>> 0;
      game = Lode.create(Lode.FLEETS[fleet], Lode.mulberry32(seed));
    }
    render();
    status.textContent = "Střílej, nebo nech hru dohrát.";
  }

  function resetSame() {
    token += 1;
    game = Lode.fromShips(game.ships);
    render();
  }

  function render() {
    score.textContent = String(game.shots);
    var cells = grid.querySelectorAll(".cell");
    for (var i = 0; i < cells.length; i++) {
      var x = Number(cells[i].dataset.x);
      var y = Number(cells[i].dataset.y);
      var view = Lode.cellView(game, x, y);
      cells[i].className = "cell " + view;
      if (game.last && game.last.x === x && game.last.y === y) cells[i].classList.add("fresh");
      var blocked = view === "ruled" || view.indexOf("sunk") === 0 || view === "hit" || view === "miss";
      cells[i].disabled = game.over || blocked;
      cells[i].setAttribute("aria-label", "řada " + (y + 1) + ", sloupec " + (x + 1));
    }
  }

  function buildGrid() {
    var y, x, tick, cell;
    tick = document.createElement("div");
    tick.className = "tick";
    grid.appendChild(tick);
    for (x = 0; x < 10; x++) {
      tick = document.createElement("div");
      tick.className = "tick";
      tick.textContent = String(x + 1);
      grid.appendChild(tick);
    }
    for (y = 0; y < 10; y++) {
      tick = document.createElement("div");
      tick.className = "tick";
      tick.textContent = String(y + 1);
      grid.appendChild(tick);
      for (x = 0; x < 10; x++) {
        cell = document.createElement("button");
        cell.type = "button";
        cell.className = "cell";
        cell.dataset.x = String(x);
        cell.dataset.y = String(y);
        cell.addEventListener("click", onCell);
        grid.appendChild(cell);
      }
    }
  }

  function onCell(event) {
    if (!game || game.over) return;
    token += 1;
    var x = Number(event.currentTarget.dataset.x);
    var y = Number(event.currentTarget.dataset.y);
    var result = Lode.fire(game, x, y);
    render();
    if (result === null) return;
    if (game.over) status.textContent = "Potopeno. " + game.shots + " ran.";
    else if (result === "sunk") status.textContent = "Potopeno.";
    else if (result === "hit") status.textContent = "Zásah.";
    else status.textContent = "Voda.";
  }

  function sleep(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  async function replay(strategy) {
    var mine = ++token;
    var ships = game.ships;
    game = Lode.fromShips(ships);
    render();
    var rng = Lode.mulberry32((seed * 97 + (strategy === "checker" ? 1 : 2)) >>> 0);
    var slow = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    status.textContent = strategy === "checker" ? "Šachovnice střílí." : "Náhodná střelba střílí.";
    while (!game.over && mine === token) {
      var cell = Lode.choose(game, strategy, rng);
      if (!cell) break;
      Lode.fire(game, cell[0], cell[1]);
      render();
      if (slow) await sleep(30);
    }
    if (mine === token && game.over) status.textContent = "Potopeno. " + game.shots + " ran.";
  }

  function showResults() {
    var data = globalThis.LODE_RESULTS;
    if (!data) {
      finding.textContent = "Rada střílet ob políčko. Čísla z her tu nejsou.";
      return;
    }
    var bez = data.fleets.bez;
    var sub = data.fleets.s;
    finding.textContent =
      "Bez jednopalubových lodí šachovnice ušetří v průměru " +
      cz(bez.save.mean, 1) +
      " rány. Se čtyřmi jedničkami už jen " +
      cz(sub.save.mean, 1) +
      " rány, a v " +
      Math.round((100 * sub.worse) / sub.save.n) +
      " % her je naopak delší.";

    function line(label, pack) {
      var p = document.createElement("p");
      p.className = "result-line";
      var worse = Math.round((100 * pack.worse) / pack.save.n);
      p.textContent =
        label +
        ": šachovnice " +
        cz(pack.checker.mean, 1) +
        ", náhoda " +
        cz(pack.random.mean, 1) +
        ", úspora " +
        cz(pack.save.mean, 1) +
        ". Delší ve " +
        worse +
        " % her.";
      numbers.appendChild(p);
    }
    line("Lodě 4, 3, 3, 2, 2", bez);
    line("A čtyři jedničky", sub);

    method.textContent =
      "Každé číslo je " +
      data.n.toLocaleString("cs-CZ") +
      " her na stejných rozestaveních. Lodě se nesmí dotýkat ani rohem. Obě strategie po zásahu loď dodělají a po potopení si okolí vyškrtnou bez rány. Liší se jen lovem: šachovnice střílí sudá pole, dokud zbývá loď delší než jedno pole. Směrodatná chyba úspory je " +
      cz(bez.save.se, 2) +
      " a " +
      cz(sub.save.se, 2) +
      " rány.";
  }

  document.getElementById("new").addEventListener("click", function () {
    deal(false);
  });
  document.getElementById("same").addEventListener("click", function () {
    resetSame();
    status.textContent = "Stejné lodě, čisté pole.";
  });
  document.getElementById("checker").addEventListener("click", function () {
    replay("checker");
  });
  document.getElementById("random").addEventListener("click", function () {
    replay("random");
  });
  document.querySelectorAll('input[name="fleet"]').forEach(function (input) {
    input.addEventListener("change", function () {
      if (!input.checked) return;
      fleet = input.value;
      deal(false);
    });
  });

  buildGrid();
  showResults();
  deal(true);
})();
