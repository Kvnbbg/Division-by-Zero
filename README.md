# Division by Zero — TDAAH

TDAAH — appareil de mesure métrique et conversion.

Interface **CSS d’abord**, logique **JavaScript** ensuite (à la place d’une page statique).
CLI Python conservé pour usage local.

Auteur : **Kevin Marville** (Kvnbbg)  
UI / UX : [techandstream.com](https://techandstream.com) · [kvnbbg.fr](https://kvnbbg.fr)  
Streams : [kvnbbg-creations.io](https://kvnbbg-creations.io)  
Œuvre associée : [Silence et Respect — versions et consignes NFT](web/silence-et-respect.html)

## Démarrage web

Ouvrir `web/index.html` dans un navigateur, ou :

```bash
python3 -m http.server 8765 --directory web
```

## Comparer deux prélèvements du Rhône

Après avoir démarré le serveur local ci-dessus, ouvrir [le comparateur](http://127.0.0.1:8765/rhone.html). Il contient 24 analyses de 12 prélèvements à Lyon en 2024, issues de [Hub’Eau / Naïades](https://www.data.gouv.fr/dataservices/hubeau-qualite-des-cours-deau). [L’archive](web/data/rhone-lyon-2024.json) contient la requête exacte, les unités, les codes de méthode et les qualifications d’origine. Aucune valeur n’est simulée.

Le pH et la conductivité à 25 °C sont comparés séparément par écart absolu : valeur B moins valeur A, avec signe et unité, sans pourcentage ni seuil d’alerte. L’outil refuse l’écart si unité, méthode, station, support ou fraction divergent ou si la mesure n’est pas validée. Ce n’est ni une surveillance en direct ni un avis sur la pollution ou la potabilité.

```bash
node --test web/test-numeric-parity.js
```

## Propriété intellectuelle

Le code est sous Apache-2.0.  
Filigranes, marque, musique, visuels et instructions NFT restent © Kevin Marville.
Voir `NOTICE` et `web/silence-et-respect.html`.
