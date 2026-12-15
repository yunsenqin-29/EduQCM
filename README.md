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

### Quiz partagé : guide numérique

Le quiz utilise PHP et SQLite pour conserver les modifications de l’administration et calculer les scores individuels côté serveur. Il n’y a pas de classement public. Il faut ouvrir le site via le serveur PHP (et non ouvrir `index.html` directement) :

```sh
php -S 127.0.0.1:8000
```

Ouvre ensuite <http://127.0.0.1:8000>. Dans Codespaces, saisis d'abord le mot de passe administrateur de façon masquée dans le terminal, puis démarre le serveur sur une adresse accessible depuis le navigateur :

```sh
read -rsp "Mot de passe administrateur : " QCM_ADMIN_PASSWORD; printf '\n'; export QCM_ADMIN_PASSWORD
php -S 0.0.0.0:8000
```

Ne mets jamais le mot de passe dans le dépôt, dans un fichier suivi par Git ou dans le code. Pour un Codespace partagé, préfère un secret Codespaces nommé `QCM_ADMIN_PASSWORD` et redémarre le Codespace après l'avoir ajouté. Dans l'onglet **Ports**, rends le port `8000` public pour partager l'URL. Toute personne ayant le lien public pourra participer; l'administration reste protégée par un identifiant autorisé et le mot de passe serveur. Le formulaire ne préremplit ni ne mémorise ces informations.

Depuis **Administration**, connecte-toi puis modifie les questions, les quatre choix, les réponses attendues et les explications. Les choix laissés vides ne s'affichent pas. Une question est corrigée automatiquement une fois ses choix et ses bonnes réponses correctement configurés; sinon, le participant affiche la correction sans score automatique. Chaque question notée vaut jusqu'à 100 points. En mode « toutes les bonnes réponses », les points sont proportionnels aux bonnes réponses cochées et toute mauvaise réponse met la question à 0; en mode « une bonne réponse suffit », une bonne réponse sans mauvaise sélection vaut 100 points. Le résultat affiche aussi les questions entièrement réussies, par exemple 12/16. Enregistre pour partager les modifications. Les tentatives déjà commencées gardent leur version du quiz; les changements s'appliquent aux nouvelles tentatives.

À la fin, le participant peut télécharger son score en JPEG ou partager un lien vers son résultat. Le lien affiche uniquement cette tentative, pas un classement. Les résultats restent vérifiables tant que le serveur et ses données sont conservés.

### Lien statique de test

Le site statique est publié par GitHub Pages à <https://yunsenqin-29.github.io/EduQCM/> et ne demande pas de serveur PHP maintenu par l’organisateur. Le contenu de `static/quiz.json`, y compris les réponses et explications, est public. Les scores et liens partagés sont calculés dans le navigateur et ne sont pas vérifiés; les modifications faites dans l’administration PHP ne sont pas automatiquement répercutées sur cette version.

Le jeu actuel contient 16 questions, dont 2 configurées avec des choix et une note automatique. Les 14 autres affichent leur correction sans rapporter de points. Après avoir mis à jour le quiz côté PHP, copie le fichier `data/quiz.json` vers `static/quiz.json` puis pousse les changements sur `main` pour redéployer le lien.

Pour ne pas laisser un Codespace ouvert, déploie l'application PHP et son dossier `data/` chez un hébergeur qui conserve les fichiers. Une version entièrement statique et hors ligne ne peut pas garder les bonnes réponses secrètes ni faire corriger les scores par le serveur. Une suppression du Codespace ou de ses fichiers efface les données locales. Le dépôt étant public, ne publie pas d'informations internes ou confidentielles dans le quiz.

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