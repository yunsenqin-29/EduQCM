<img src="LOGO.png" alt="Description de l'image" width="700" height="200">

## Présentation du projet

Ce projet est une plateforme de gestion de Questionnaires à Choix Multiples (QCM) destinée aux enseignants et aux élèves

## Les langages utilisés :
* [![PHP][PHP]][PHP-url]
* [![HTML][HTML]][HTML-url]
* [![CSS][CSS]][CSS-url]
* [![Bootstrap][Bootstrap]][Bootstrap-url]
* [![JQuery][JQuery]][JQuery-url]
* [![MySQL][MySQL]][MySQL-url]

## Fonctionnalités Implémentées

### Création de QCM par les enseignants :
- Les enseignants peuvent créer des QCM en spécifiant les questions, les options de réponse et les bonnes réponses.
- Possibilité d'ajouter, de modifier et de supprimer des questions dans les questionnaires.

### Affectation de QCM aux élèves :
- Les enseignants peuvent assigner des QCM spécifiques à des élèves, définissant ainsi les évaluations à effectuer.

### Gestion des résultats des élèves :
- Accès aux résultats détaillés des élèves pour chaque QCM.
- Visualisation des performances individuelles, y compris les réponses correctes et incorrectes.

### Administration des comptes des élèves :
- Gestion des comptes des élèves, incluant la création, la modification et la suppression de comptes.
- Maintien d'une liste d'élèves associés aux cours.

### Application autonome : guide numérique

Une version autonome du QCM est disponible à la racine du dépôt (`index.html`). Elle s'ouvre dans un navigateur sans installation ni base de données :

```sh
php -S 127.0.0.1:8000
```

Puis ouvrir <http://127.0.0.1:8000>. Il est également possible d'ouvrir directement `index.html`.

Les questions et explications fournies sont préchargées. Dans **Modifier le QCM**, tu peux les corriger, en ajouter ou en supprimer. Chaque question propose quatre choix et une règle de réponse : une seule bonne réponse, toutes les bonnes réponses à cocher, ou une bonne réponse suffit (sans sélectionner de mauvaise réponse). Les champs laissés vides ne s'affichent pas aux participants. Le quiz corrige automatiquement les questions configurées et affiche la réponse et l'explication pour les autres. Les modifications restent dans le stockage local du navigateur ; utilise **Exporter une copie** pour les sauvegarder ou les transférer vers un autre appareil. Cette version autonome est indépendante de la base MySQL de l'application PHP.

## Roadmap
- [x] Possibilité pour les enseignants de gérer l'ensemble des QCM, indépendamment de leur affectation à des élèves.
- [x] Opérations telles que l'ajout, la modification et la suppression de QCM existants.
- [x] gestion des comptes des éléves
- [ ] création d'un role administrateur permenttant l'ajout d'enseignants
- [ ] Intégration d'un tableau de bord analytique pour permettre aux enseignants de suivre les performances de la classe au fil du temps.
- [ ] Mise en place d'un système de notifications pour alerter les élèves des nouveaux devoirs et échéances.
- [ ] Ajout d'une fonctionnalité permettant aux élèves de revoir et de pratiquer les quiz passés.
- [ ] Amélioration de l'interface utilisateur pour une expérience utilisateur plus engageante et intuitive.
- [ ] Introduction de la gestion de groupes où les enseignants peuvent assigner des quiz à des groupes spécifiques.

## Licence

Distribué sous licence MIT. Assurez-vous d'ajouter l'attribution au projet en incluant le droit d'auteur dans votre documentation ou interface utilisateur. Consultez le fichier [`LICENCE.txt`](LICENCE.txt) pour plus d'informations.

<!-- MARKDOWN LINKS & IMAGES -->
[Bootstrap.com]: https://img.shields.io/badge/Bootstrap-7952B3?style=flat&logo=Bootstrap&logoColor=white
[JQuery.com]: https://img.shields.io/badge/jQuery-0769AD?style=flat&logo=jQuery&logoColor=white
[PHP]: https://img.shields.io/badge/PHP-777BB4?style=flat&logo=PHP&logoColor=white
[HTML]: https://img.shields.io/badge/HTML-E34F26?style=flat&logo=HTML5&logoColor=white
[CSS]: https://img.shields.io/badge/CSS-1572B6?style=flat&logo=CSS3&logoColor=white
[MySQL]: https://img.shields.io/badge/MySQL-4479A1?style=flat&logo=MySQL&logoColor=white

[Bootstrap-url]: https://getbootstrap.com/
[JQuery-url]: https://jquery.com/
[PHP-url]: https://www.php.net/
[HTML-url]: https://developer.mozilla.org/en-US/docs/Web/HTML
[CSS-url]: https://developer.mozilla.org/en-US/docs/Web/CSS
[MySQL-url]: https://www.mysql.com/