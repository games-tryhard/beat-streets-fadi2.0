# Beat Streets — Fadi vs Brainrots (Web)

Version navigateur HTML/CSS/JavaScript, sans dépendance npm.

## Lancer
Ouvrir `index.html` dans Chrome, Edge ou Firefox, ou publier le dossier sur Vercel.

## Commandes PC
- Déplacement : `W A S D` ou flèches
- Combo de frappes : `Espace` (enchaîner les coups)
- Frappe puissante : `F` (gros dégâts et dégâts aux murs)
- Dash : `Maj`
- Pause : `P`
- Activer/désactiver construction : `B`
- Choisir un mur : `1`
- Choisir un sol : `2`
- Placer une pièce : clic gauche dans l'arène en mode construction
- Retirer une pièce : clic droit sur la pièce

## Construction
- Murs et sols illimités, sans ressources.
- Les murs bloquent le déplacement du héros et des Brainrots.
- Les Brainrots peuvent attaquer les murs qui leur barrent la route.
- La frappe puissante de Fadi endommage les murs.
- Les sols sont des plateformes visuelles qui donnent un léger bonus de vitesse à Fadi.

## Déploiement Vercel
1. Téléverser le contenu de ce dossier dans la racine du dépôt GitHub.
2. Dans Vercel, importer le dépôt (ou attendre le déploiement automatique après le commit).
3. Framework Preset : `Other`; Build Command vide; Output Directory `.`.
4. Déployer.

Cette version est une adaptation web arcade. Elle ne remplace pas automatiquement le moteur Python/Pygame original.
