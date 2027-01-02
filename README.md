# Muslim Traders

The website of Muslim Traders, the official Pakistan Tobacco Company (PTC) distributor in Chakwal, Pakistan. In business since 1988.

**Live site: https://muslim-traders.vercel.app**

[![The shop at night: the shutter rolls up and the MT coin rolls past the shelves](docs/launch.webp)](https://muslim-traders.vercel.app/launch.mp4)

[Watch the launch video with sound](https://muslim-traders.vercel.app/launch.mp4) (20 seconds)

## What's on the page

The homepage is a 3D shop at night. Scrolling rolls up the shutter, and the white MT coin rolls in from the street and leads the way along the shelves. Every box carries the name of a real brand.

| History                                                              | Price list                                                             |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| ![The 1988 shelf, with the MT coin on the counter](docs/history.jpg) | ![The price list, with one brand's price shown large](docs/prices.jpg) |

- **History:** one stretch of shelves for each partner, stocked with its own brands: Haleeb Foods (1988–2008), Procter & Gamble (1990–2007), Super Crisp Industries (1991–2011) and Pakistan Tobacco Company (2007 to today).
- **Price list:** search by brand or filter by cigarettes and Velo, then pick the outer, standard, filer or non-filer price.
- **Services and brands:** what the business does for shops, and the PTC brands it supplies.
- **Contact:** phone number, directions, opening hours, and whether the office is open right now in Chakwal. Open Saturday to Thursday, 7:30 AM to 7:30 PM. Closed on Friday.

It works on phones, tablets and computers. The words still show if the 3D shop can't load, and people who turn off animation get a still version.

## Change something

| To change                                                        | Edit                                                                                                                         |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Prices, partner history and brands (also the names on the boxes) | `client/src/data.ts`                                                                                                         |
| Phone number, map link and services                              | `client/src/designs/parts.tsx`                                                                                               |
| Opening hours                                                    | `parts.tsx` (the list), `hours.ts` (open or closed now), both in `client/src/designs/`, and `client/index.html` (for Google) |
| Order of the page                                                | `client/src/designs/ShopDesign.tsx` and `Sections.tsx`                                                                       |
| Price list layout                                                | `client/src/designs/PriceBoard.tsx`                                                                                          |
| 3D shop                                                          | `client/src/designs/ShopScene.tsx`                                                                                           |
| Colours, fonts and spacing                                       | `client/src/designs/shop.css`                                                                                                |
| Title, description and Google details                            | `client/index.html`                                                                                                          |

The phone number is also in `client/index.html`, for Google.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer and [pnpm](https://pnpm.io).

```bash
git clone https://github.com/abdullahrauf245-hue/muslim-traders-2.git
cd muslim-traders-2
pnpm install
pnpm dev
```

Then open http://localhost:3000.

| Command             | What it does                                            |
| ------------------- | ------------------------------------------------------- |
| `pnpm dev`          | Runs the site and updates it as you edit                |
| `pnpm check`        | Checks the types                                        |
| `pnpm vitest run`   | Tests the opening hours                                 |
| `pnpm format`       | Tidies the code                                         |
| `pnpm build:vercel` | Builds the site the way Vercel does, into `dist/public` |
| `pnpm preview`      | Shows the built site                                    |

## Going live

Every push to `main` goes live through Vercel.

The build also writes the page's words into `index.html`, so Google can read them without running the 3D shop, and makes a proper "page not found" page.

## Built with

React 19, TypeScript, Vite 7, three.js and Tailwind CSS 4. Headings are set in Cinzel. Hosted on Vercel.

## Contact

Mohallah Eid Gah, Chakwal, Pakistan · [+92 543 669062](tel:+92543669062) · [Google Maps](https://www.google.com/maps?cid=3984977040864506281)

## License

MIT
