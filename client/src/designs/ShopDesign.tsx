import { lazy, Suspense, type ComponentType } from "react";
import { partners } from "./parts";
import PriceBoard from "./PriceBoard";
import Sections from "./Sections";
import "./shop.css";

// The words load first; if the scene cannot load, the page still reads in full
const ShopScene = lazy<ComponentType>(() =>
  import("./ShopScene").catch(() => ({ default: () => null }))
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
              <div className="lk-offer">
                <p className="lg-slogan">A legacy of trust</p>
                <p>
                  Official PTC distributor in Chakwal. In business since 1988.
                </p>
                <a className="ds-button" href="#prices">
                  See the price list
                </a>
              </div>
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
