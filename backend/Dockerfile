# 1. Utiliser une image officielle Node.js
FROM node:22-alpine

# 2. Définir le répertoire de travail
WORKDIR /app

# 3. Copier les fichiers des dépendances
COPY package.json package-lock.json ./

# 4. Installer les dépendances de production
RUN npm ci --omit=dev

# 5. Copier le code source
COPY --chown=node:node src ./src

# 6. Définir l'environnement de production
ENV NODE_ENV=production

# 7. Utiliser un utilisateur non privilégié
USER node

# 8. Documenter le port du backend
EXPOSE 5000

# 9. Démarrer le serveur
CMD ["node", "src/server.js"]