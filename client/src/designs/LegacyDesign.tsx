import { timelineData } from "@/data";
import { CoinPile, RollScene, SpinScene } from "./CoinScenes";
import { openNow } from "./hours";
import { hours, operations, PHONE, TEL } from "./parts";
import PriceBoard from "./PriceBoard";
import "./designs.css";
import "./legacy.css";

const { retail, wholesale, stock, trade } = operations;
const partners = timelineData.map(e => ({
  ...e,
  name: e.business.replace(" (PTC)", ""),
}));
const ptc = partners[partners.length - 1];

/* Legacy: the MT coin rolls through the company's history, then counts out its prices. */
export default function LegacyDesign() {
  const open = openNow(new Date());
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
        <section className="lg-ops">
          <h2>What we do for your shop</h2>
          <dl>
            {[retail, wholesale, stock, trade].map(o => (
              <div key={o.title}>
                <dt>{o.title}</dt>
                <dd>{o.text}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="lg-owner">
          <blockquote>
            <p>
              “Our foundation was built in 1988 on a simple promise: unwavering
              reliability.”
            </p>
            <footer>
              <strong>Abdul Rauf Athar</strong>
              Founder and Managing Director
            </footer>
          </blockquote>
        </section>
        <section className="lg-brands">
          <h2>PTC brands we supply</h2>
          <ul>
            {ptc.brands.map(b => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </section>
        <section id="contact" className="lg-contact">
          <div className="lg-call">
            <h2>{open ? "We’re open now" : "We’re closed right now"}</h2>
            <a className="lg-phone" href={TEL}>
              {PHONE}
            </a>
            <address>Mohallah Eid Gah, Chakwal, Pakistan</address>
          </div>
          <div className="lg-counter">
            <SpinScene />
          </div>
          <dl>
            {hours.map(h => (
              <div key={h.day}>
                <dt>{h.day}</dt>
                <dd>{h.time}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </div>
  );
}
