# MakeYourBoard — Commandes utiles

## 1. Lancer le site en local
npm run dev

Ouvrir le site : http://localhost:3000


Ouvrir :

http://127.0.0.1:3000

**Arrêter le serveur :**

`Ctrl + C` dans le terminal.

---

## 2. Générer les thumbnails
npx tsx scripts/generate-thumbnails.ts

---

## 3. Jack Position Editor

npm run dev -- --webpack --hostname 127.0.0.1

**Ouvrir le Jack Position Editor :**

http://localhost:3000/connectors

Ou, avec l'adresse explicite :

http://127.0.0.1:3000/connectors




## 5. Dépannage Next.js

rm -rf .next
npm run dev

## 6. Git

git add .
git commit -m "Description des modifications"
git push

