# Muslim Traders

[![React](https://img.shields.io/badge/React-19-blue?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7-orange?logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-blue?logo=tailwindcss)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Vercel](https://img.shields.io/badge/Vercel-Ready-black?logo=vercel)](https://vercel.com/)

The website of Muslim Traders, official PTC distributor in Chakwal, Pakistan, in business since 1988. Live at https://muslim-traders.vercel.app

The homepage is a 3D shop at night, drawn with three.js. Scrolling rolls up the shutter and walks past the shelves, one stretch for each partner since 1988. Below it are the price list, services, brands, phone number and opening hours.

- `client/src/data.ts`: prices and partner history
- `client/src/designs/parts.tsx`: phone number, opening hours and services
- `client/src/designs/ShopDesign.tsx`: the page
- `client/src/designs/ShopScene.tsx`: the 3D shop
- `client/src/designs/shop.css`: colours, type and layout

Every push to `main` goes live through Vercel.

## 🎬 Launch video

[![The shop at night: the shutter rolls up and the MT coin rolls past the shelves](docs/launch.webp)](https://muslim-traders.vercel.app/launch.mp4)

Click the picture to [watch the video with sound](https://muslim-traders.vercel.app/launch.mp4) (20 seconds).

## 🚀 Quick Start

```bash
# Clone & Install (pnpm recommended)
git clone <repo> && cd "Muslim Traders manus"
pnpm install

# Development (localhost:3000)
pnpm dev

# Build & Preview
pnpm build
pnpm preview

# Production Build & Start
pnpm build
pnpm start
```

**Live Preview**: Run `pnpm dev` – opens [http://localhost:3000](http://localhost:3000).

## 🛠 Tech Stack

| Category              | Technologies                                                            |
| --------------------- | ----------------------------------------------------------------------- |
| **Framework**         | React 19 + TypeScript 5.6                                               |
| **Build Tool**        | Vite 7 + Tailwind CSS 4 (@tailwindcss/vite)                             |
| **UI Library**        | Shadcn/UI (buttons, dialogs, dropdowns) + Lucide icons                  |
| **Styling**           | Tailwind + `shop.css`                                                   |
| **Routing/State**     | Wouter + React Hooks                                                    |
| **3D and motion**     | three.js + CSS scroll animations                                        |
| **Server**            | Express.js (static SPA hosting)                                         |


## 💼 Business Context

- **Founded**: 1988, Mohallah Eid Gah, Chakwal, Pakistan.
- **Leadership**: Abdul Rauf Athar (Founder & Managing Director).
- **Current Flagship Partner**: Pakistan Tobacco Company (PTC) — the first multinational established in Pakistan (1947).
- **Past Partnerships**: Haleeb Foods (1988–2008), P&G (1990–2007), Super Crisp (1991–2011).
- **Network Scope**: 375+ exclusive distributors, 400,000+ retail stores across the region.
- **Contact**: +92 543 669062 | Mon-Thu/Sat 7:30AM-7:30PM.

## 🚀 Deployment

**Vercel** (one-click):

```bash
pnpm build:vercel  # Or full build
vercel --prod
```

- `pnpm build:vercel` also writes the page text into `index.html` and makes `404.html`.
- Prod server bundles to `dist/index.js`.

## 🤝 Contributing

1. Fork & PR.
2. Reuse the colours and classes in `shop.css`.
3. `pnpm format` (Prettier).
4. `pnpm check` (TypeScript).

## 📄 License

MIT © Muslim Traders

---

**Built with ❤️ to power the next generation of FMCG distribution.**
