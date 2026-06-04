# AWS ML Cost Estimator

A tool that estimates AWS GPU/CPU costs based on your laptop's runtime — built for AI/ML engineers who want to know what a job will cost *before* the bill arrives.

## Run locally

```bash
npm install
npm run dev
```

Opens at `http://localhost:5173`.

## Deploy — three options, easiest first

### Option 1 — StackBlitz (fastest, ~2 min, no account needed)

1. Go to **https://stackblitz.com/fork/vite-react**
2. Delete the default files in `src/`
3. Drag-and-drop this whole folder into the file tree (or copy-paste each file)
4. StackBlitz auto-runs it and gives you a shareable URL like `https://stackblitz.com/edit/xxx`

Pros: instant, free, no signup
Cons: URL is StackBlitz-branded, project lives inside their editor

### Option 2 — Vercel (best for a real shareable site, ~5 min)

1. Create a free account at **https://vercel.com**
2. Push this folder to GitHub:
   ```bash
   git init
   git add .
   git commit -m "first commit"
   gh repo create aws-ml-cost-estimator --public --source=. --push
   # (or create the repo on github.com manually and push)
   ```
3. On Vercel → "Add New Project" → import your GitHub repo
4. Vercel auto-detects Vite and deploys. You'll get a URL like `aws-ml-cost-estimator.vercel.app`
5. Every `git push` redeploys automatically

Pros: fast, free, custom domain support, professional URL
Cons: needs GitHub

### Option 3 — Netlify drop (no GitHub, ~3 min)

1. Build the project locally:
   ```bash
   npm install
   npm run build
   ```
2. Go to **https://app.netlify.com/drop**
3. Drag the `dist/` folder onto the page
4. You get a URL like `random-name.netlify.app`

Pros: no GitHub, no account required at first
Cons: redeploys require re-dragging the folder

## Stack

- React 18 + Vite
- Tailwind CSS for styling
- recharts for the bar chart
- lucide-react for icons

## Files

```
.
├── index.html              Entry HTML
├── package.json            Dependencies
├── vite.config.js          Vite config
├── tailwind.config.js      Tailwind config
├── postcss.config.js       PostCSS config
└── src/
    ├── main.jsx            React entry
    ├── App.jsx             The whole estimator component
    └── index.css           Tailwind directives
```
