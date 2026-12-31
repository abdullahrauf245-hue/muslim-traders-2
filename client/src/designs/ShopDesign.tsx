import { lazy, Suspense, type ComponentType } from "react";
import { partners } from "./parts";
import PriceBoard from "./PriceBoard";
import Sections from "./Sections";
import "./shop.css";

// The words load first; if the scene cannot load, the page still reads in full
const load = () => import("./ShopScene");
const ShopScene = lazy<ComponentType>(() =>
  load()
    // A slow connection can drop the file once, so it gets a second chance
    .catch(() => new Promise(r => setTimeout(r, 2000)).then(load))
    .catch(() => ({ default: () => null }))
);

/** The homepage: the scene draws the name and the years the text spells out. */
export default function ShopDesign() {
  return (
    <div className="ds lg lk lk-shop">
      <header className="lg-nav">
        <nav aria-label="Main">
          <a href="#prices">Prices</a>
          <a href="#history">History</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>
      <main>
        <section className="ds-track lk-track" data-track>
          <div className="ds-stage">
            <Suspense fallback={null}>
              <ShopScene />
            </Suspense>
          </div>
          <div className="ds-beats">
            <div className="lk-hero">
              <h1 className="lk-drawn">
                <span>Muslim</span> <span>Traders</span>
              </h1>
              <a className="lk-cue" href="#history">
                Scroll down to see our story since 1988
                <svg viewBox="0 0 24 32" aria-hidden="true">
                  <path d="M12 2v27M2 19l10 10 10-10" />
                </svg>
              </a>
            </div>
            <h2 className="sr-only" id="history">
              History
            </h2>
            {partners.map(e => (
              <div className="lg-beat" key={e.year}>
                <div>
                  <h3>
                    <span className="lk-year lk-drawn">{e.year}</span>{" "}
                    <span className="lk-partner">{e.name}</span>
                  </h3>
                  <p className="lg-years">
                    {e.endYear === "Present"
                      ? "Our partner today"
                      : `Until ${e.endYear}`}
                  </p>
                  <p>{e.brands.join(", ")}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <PriceBoard />
        <Sections />
      </main>
    </div>
  );
}
