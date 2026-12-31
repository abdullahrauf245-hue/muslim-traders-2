import { CoinPile, RollScene, SpinScene } from "./CoinScenes";
import { partners } from "./parts";
import PriceBoard from "./PriceBoard";
import Sections from "./Sections";
import "./designs.css";
import "./legacy.css";

/* Legacy: the MT coin rolls through the company's history, then counts out its prices. */
export default function LegacyDesign() {
  return (
    <div className="ds lg">
      <header className="lg-nav">
        <nav aria-label="Main">
          <a href="#prices">Prices</a>
          <a href="#history">History</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>
      <main>
        <section className="ds-track lg-track" data-track>
          <div className="ds-stage">
            <RollScene />
          </div>
          <div className="ds-beats">
            <div className="lg-hero">
              <h1>
                <span>
                  <span>Muslim</span>
                </span>{" "}
                <span>
                  <span>Traders</span>
                </span>
              </h1>
              <div className="lg-offer">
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
                  <h3>{e.name}</h3>
                  <p className="lg-years">
                    {e.year} to {e.endYear.replace("Present", "today")}
                  </p>
                  <p>{e.brands.join(", ")}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <PriceBoard art={rupees => <CoinPile rupees={rupees} />} />
        <Sections counter={<SpinScene />} />
      </main>
    </div>
  );
}
