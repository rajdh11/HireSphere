# HireSphere — Client (React + Vite)

Frontend web application for the **HireSphere Applicant Tracking System (ATS)**.

## Live Deployment (Vercel)

- **Frontend URL (Vercel)**: [https://client-nine-bice-18.vercel.app/](https://client-nine-bice-18.vercel.app/)
- **Backend API URL (Render)**: [https://hiresphere-8oac.onrender.com](https://hiresphere-8oac.onrender.com)

### Vercel Configuration

When deploying the `client` folder on Vercel:

- **Root Directory**: `client`
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

For React Router client-side routes (e.g. `/jobs`, `/login`, `/admin/dashboard`), include a `vercel.json` inside `client/`:

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

## Local Development

```bash
cd client
npm install
npm run dev
```

## Production Build

```bash
npm run build
```
