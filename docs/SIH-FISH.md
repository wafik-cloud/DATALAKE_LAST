# DATALAKE dans SIH-FISH

Le portail et le module partagent une origine HTTPS et le cookie HttpOnly sécurisé du portail. Le navigateur ouvre /ouvrir/datalake. Caddy publie le module sur /datalake/ et transmet /datalake/api/ à l’API. Chaque requête protégée vérifie la session et les droits auprès du service portail sur le réseau Docker sih-fish_default. La désactivation d’un compte ou le retrait de ses droits prend effet dès la requête suivante.

Après installation du module dans le portail, ajouter au fichier .env de production les deux lignes suivantes.

    COMPOSE_FILE=docker-compose.yml:compose.sih.yml
    SIHFISH_ORIGIN=https://172.16.10.101:18200

Vérifier avec docker compose config --services et docker compose config --images. Construire avec docker compose build api web. Attendre la fin de tous les imports et vérifier le prochain déclenchement avant docker compose up -d --no-deps api web. Vérifier /health sur la boucle locale, le journal du planificateur et le parcours du portail. L’ancien port web redirige vers le portail. Les comptes locaux sont conservés mais ne permettent plus de se connecter. Ne pas réinitialiser les volumes ni démarrer de seconde API de production.

Pour revenir en arrière, restaurer le fichier .env et les images api et web précédents, puis recréer uniquement ces deux services hors import. Cette opération réactive les comptes locaux.
