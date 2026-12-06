# Lodě ob políčko

## Co a proč

Chtěl jsem vědět, jestli školní rada „střílej ob políčko“ v námořní bitvě opravdu šetří rány, a kdy přestane. Pole je 10×10. Lodě se nesmí dotýkat ani rohem. Jedno loďstvo je 4, 3, 3, 2, 2. Druhé má navíc čtyři jednopalubové lodě.

Rada dává smysl jen tehdy, když každá loď leží na sudém i lichém poli. To platí od délky dva výš. Jednopalubová loď sedí jen na jedné barvě šachovnice, takže polovina z nich na sudá pole vůbec nepřijde.

## Co vzniklo

Stránka `docs/index.html` a engine v `docs/engine.js`. Dá se hrát myší, nebo nechat totéž rozestavení dohrát šachovnici a náhodnou střelbu. Obě po zásahu loď dodělají a po potopení si okolí vyškrtnou bez další rány. Liší se jen tím, kam střílejí, dokud žádná loď není rozstřílená.

Dvacet tisíc her na stejných rozestaveních, semeno 20261206:

| Loďstvo | Šachovnice | Náhoda | Úspora | Šachovnice delší |
| --- | ---: | ---: | ---: | ---: |
| 4, 3, 3, 2, 2 | 45,3 | 53,1 | 7,8 | 27 % |
| a čtyři jedničky | 58,4 | 59,5 | 1,1 | 43 % |

Směrodatná chyba úspory je 0,09 a 0,07 rány. Mediány jsou 46 proti 53 a 59 proti 60.

Bez jedniček tedy šachovnice ušetří necelých osm ran. Se čtyřmi jedničkami už jen jednu, a ve 43 % her je naopak delší.

## Co nefungovalo

Sonda před měřením hlásila úsporu asi jedenáct a asi jednu ránu. Lovec v ní střílel i do okolí potopené lodě. Když se v hotovém enginu škrtání okolí vypne, na čtyřech tisících her vyjde úspora 10,9 a 1,2. Rozpad rady po přidání jedniček tedy není důsledek toho, že se okolí nepočítá. Na stránce zůstává verze, která okolí za ránu nepočítá.

Rozestavení není los ze všech myslitelných plánů najednou. Lodě se kladou od nejdelší a každá si losuje jen z poloh, které se v tu chvíli vejdou.

## Další hodina

Nechal bych lodě, ať se smí dotýkat bokem. Pak už zásah nemusí patřit jedné lodi a obě strategie by se musely rozhodovat jinak. A přidal bych třetího hráče, který nestřílí ob políčko, ale na políčko, kde se zbývající lodě ještě vejdou nejčastěji.
