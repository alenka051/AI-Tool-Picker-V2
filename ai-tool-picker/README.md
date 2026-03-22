# 🤖 AI Tool Picker

Aplikacija koja ti pomaže pronaći pravi AI alat za bilo koji zadatak.

---

## 🚀 Pokretanje na internetu (korak po korak)

### Korak 1 — Dobij Anthropic API ključ (besplatno)

1. Idi na [console.anthropic.com](https://console.anthropic.com)
2. Klikni **"Sign up"** i napravi račun
3. Idi na **"API Keys"** u lijevom izborniku
4. Klikni **"Create Key"** i kopiraj ključ (počinje s `sk-ant-...`)
5. Spremi ga negdje sigurno — prikazuje se samo jednom!

---

### Korak 2 — Postavi projekt na GitHub

1. Idi na [github.com](https://github.com) i prijavi se
2. Klikni **"New repository"** (zeleni gumb)
3. Naziv: `ai-tool-picker`
4. Ostavi sve ostalo kao je i klikni **"Create repository"**
5. GitHub će ti pokazati upute — prati ih za upload koda

**Ako nisi nikad koristila GitHub Desktop app:**
- Preuzmi [GitHub Desktop](https://desktop.github.com/)
- Klikni "Add" → "Add Existing Repository"
- Odaberi folder s ovim kodom
- Klikni "Publish repository"

---

### Korak 3 — Deploy na Vercel (besplatno, 2 minute)

1. Idi na [vercel.com](https://vercel.com)
2. Klikni **"Sign up"** → odaberi **"Continue with GitHub"**
3. Klikni **"Add New Project"**
4. Pronađi `ai-tool-picker` u listi i klikni **"Import"**
5. Klikni **"Deploy"** — čekaj 1-2 minute

---

### Korak 4 — Dodaj API ključ na Vercel

Ovo je VAŽNO — bez ovog koraka aplikacija neće raditi!

1. Na Vercelu, idi na svoj projekt
2. Klikni **"Settings"** (gornji izbornik)
3. Klikni **"Environment Variables"** (lijevi izbornik)
4. Klikni **"Add New"**
5. U polje **"Key"** upiši: `ANTHROPIC_API_KEY`
6. U polje **"Value"** zalijepi svoj API ključ (`sk-ant-...`)
7. Klikni **"Save"**
8. Idi na **"Deployments"** i klikni **"Redeploy"**

✅ Gotovo! Tvoja aplikacija je živa na internetu!

---

## 💻 Lokalno pokretanje (za testiranje)

```bash
# 1. Instaliraj dependencies
npm install

# 2. Napravi .env.local datoteku
cp .env.example .env.local
# Otvori .env.local i upiši svoj API ključ

# 3. Pokreni
npm run dev

# 4. Otvori http://localhost:3000
```

---

## 📁 Struktura projekta

```
ai-tool-picker/
├── src/
│   └── app/
│       ├── page.jsx          ← Glavna stranica (UI)
│       ├── layout.jsx        ← HTML layout
│       ├── global.css        ← Stilovi
│       └── api/
│           └── pick/
│               └── route.js  ← Backend logika (Claude API)
├── .env.example              ← Primjer env varijabli
├── .gitignore                ← Git ignore lista
└── package.json              ← Dependencies
```

---

## ❓ Česta pitanja

**Koliko košta?**
Vercel hosting je besplatan. Anthropic API daje besplatne kredite za početak (~$5), a cijena po upitu je manja od $0.01.

**Zašto ne radi?**
- Provjeri je li API ključ ispravno unesen na Vercelu
- Provjeri je li napravljen "Redeploy" nakon dodavanja ključa

**Mogu li promijeniti dizajn?**
Da! Sve boje su u `global.css` na vrhu datoteke, u `:root {}` sekciji.
