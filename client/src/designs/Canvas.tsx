import { useState } from "react";
import "./designs.css";

const boards = [
  {
    src: "/",
    name: "Shop",
    note: "The homepage. The shutter rolls up on the shelves, year by year.",
  },
  {
    src: "/coin",
    name: "Coin",
    note: "The MT coin rolls through the history and counts out each price.",
  },
  {
    src: "/truck",
    name: "Truck",
    note: "A painted truck is loaded, drives and unloads as you scroll.",
  },
  {
    src: "/route",
    name: "Route",
    note: "A model town. Scroll follows the stock from warehouse to shop.",
  },
  {
    src: "/stock",
    name: "Stock",
    note: "The warehouse. One carton for each year of a partnership.",
  },
  {
    src: "/rates",
    name: "Rates",
    note: "The price list as blocks, drawn to scale.",
  },
];

/* Preview only: every design side by side, live, at desktop and phone size. */
export default function Canvas() {
  const [zoom, setZoom] = useState(0.5);
  return (
    <div className="cv">
      <header>
        <h1>Muslim Traders designs</h1>
        <p>Click a frame to open it full size.</p>
        <div className="ds-seg" role="group" aria-label="Zoom">
          {[0.35, 0.5, 0.75].map(z => (
            <button
              key={z}
              type="button"
              aria-pressed={z === zoom}
              onClick={() => setZoom(z)}
            >
              {z * 100}%
            </button>
          ))}
        </div>
      </header>
      {boards.map(b => (
        <section key={b.src}>
          <h2>{b.name}</h2>
          <p>{b.note}</p>
          <div className="cv-row">
            {[
              [1440, 900],
              [390, 900],
            ].map(([w, h]) => (
              <a
                key={w}
                href={b.src}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open ${b.name}`}
                style={{ width: w * zoom, height: h * zoom }}
              >
                <iframe
                  src={b.src}
                  title={`${b.name}, ${w} pixels wide`}
                  loading="lazy"
                  tabIndex={-1}
                  style={{ width: w, height: h, transform: `scale(${zoom})` }}
                />
              </a>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
