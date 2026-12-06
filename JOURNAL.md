# Deník

## 2026-12-06 18:13 — schváleno

Zadání je KICKOFF2. Tři návrhy padly (jízdní řády PID, rodná čísla, samohlásky v telefonním pásmu). Schválená otázka: kolik ran v námořní bitvě ušetří rada „střílej ob políčko“, a při jakém loďstvu přestane platit.

Pravidla, která v návrhu zůstala bez úpravy:

- pole 10×10
- lodě se nesmí dotýkat ani rohem
- loďstvo A: 4, 3, 3, 2, 2
- loďstvo B: 4, 3, 3, 2, 2 a čtyři jednopalubové
- obě strategie po zásahu loď dodělají a po potopení si okolí vyškrtnou bez další rány
- liší se jen tím, kam střílejí, dokud žádná loď není rozstřílená

Orientační sonda před souhlasem (1 500 her, jiný kód) není výsledek. Platí až běh z tohoto adresáře.

## Rozhodnutí o modelu

Rozestavení losuji od nejdelší lodě. U každé lodě beru rovnoměrně jednu z poloh, které se vejdou do dosavadního zákazu. Když se loď nevejde, celé rozestavení zahodím a začnu znovu. To není rovnoměrný los přes všechna rozestavení světa, jen opakovatelný los z legálních poloh.

Šachovnice znamená: dokud zbývá loď délky aspoň 2, střílím jen políčka, kde je součet sloupce a řady sudý. Jednopalubové lodě na lichých políčkách přijdou na řadu až potom. Náhodná střelba losuje ze všech políček, která ještě nejsou zakázaná. Pořadí konců rozstřelené lodě je v obou strategiích náhodné.

Sousední políčko rozstřelené lodě nemůže patřit jiné lodi, protože lodě se nesmí dotýkat. Díky tomu není potřeba odhadovat, která loď je která.

## Měření

Testy v `src/test.mjs`: krátká loď na sudém poli padne na dvě rány, loď schovaná na lichém poli až po čtyřech, lichá jednička počká na konec šachovnice, okolí potopené lodě nejde znovu trefit. Tři sta rozestavení od každého loďstva se vešlo napoprvé a lodě se nedotýkají.

Dvacet tisíc spárovaných her, semeno 20261206, výstup v `docs/results.js`:

- bez jedniček: šachovnice 45,27 ran, náhoda 53,11, úspora 7,84 (směrodatná chyba 0,09). Mediány 46 a 53. Šachovnice delší v 5 310 hrách, tedy 27 %.
- čtyři jedničky: 58,35 proti 59,50, úspora 1,14 (chyba 0,07). Mediány 59 a 60. Delší ve 8 682 hrách, tedy 43 %.

Sonda před souhlasem měla úsporu asi 11 a asi 1, ale lovec si okolí potopené lodě nechával na výstřely. Stejný kód s vypnutým škrtáním okolí na 4 000 hrách dal úsporu 10,9 a 1,2. Tvar výsledku je stejný. Na stránce platí verze, která okolí nepočítá jako ránu, protože to pravidlo o dotyku říká.

Stránka `docs/index.html` přehrála na stejném rozestavení 46 a 69 ran. Stejná čísla vrátil engine mimo prohlížeč. Potopených polí bylo 14, přebytečný výstřel do vyškrtnutého pole se nekonal.
