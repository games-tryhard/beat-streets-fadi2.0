# Beat Streets — Fadi vs Brainrots (Web)

Version navigateur autonome en HTML/CSS/JavaScript. Aucun serveur ni dépendance npm nécessaire.

## Lancer en local

Ouvrir `index.html` dans un navigateur moderne (Chrome, Edge ou Firefox). Pour éviter les restrictions locales sur les images, il est préférable d'utiliser un petit serveur local, ou de publier le dossier sur Vercel.

## Commandes
- Déplacement : `W A S D` ou flèches
- Attaque : `Espace`
- Dash : `Maj`
- Pause : `P`

## Déployer sur Vercel
1. Créer un dépôt GitHub et y téléverser le contenu de ce dossier (le fichier `index.html` doit être à la racine du dépôt).
2. Sur Vercel, choisir **Add New → Project** puis importer ce dépôt.
3. Framework Preset : **Other**.
4. Build Command : laisser vide.
5. Output Directory : `.` (ou laisser la valeur par défaut si Vercel détecte le site statique).
6. Cliquer **Deploy**.

Ce projet est un port web arcade original inspiré de l'idée Beat Streets : il ne convertit pas automatiquement l'intégralité du moteur Python/Pygame du jeu source. Les assets du héros et des quatre Brainrots viennent du patch fourni. Les mécaniques présentes ici sont une première version web jouable.
