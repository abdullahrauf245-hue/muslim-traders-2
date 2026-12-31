import { useMemo } from "react";
import { timelineData } from "@/data";
import { hours, PHONE, TEL } from "./parts";
import PriceBoard from "./PriceBoard";
import { openNow } from "./hours";
import TruckScene, { horn, LeavingScene } from "./TruckScene";
import { drawBoard } from "./truckArt";
import "./designs.css";
import "./truck.css";

function History() {
  const first = Number(timelineData[0].year);
  const now = new Date().getFullYear();
  const at = (y: number) => `${((y - first) / (now - first)) * 100}%`;
  return (
    <section id="history" className="tk-history">
      <h2>On the road since {first}</h2>
      <ol>
        {timelineData.map(e => {
          const start = Number(e.year);
          const end = Number(e.endYear) || now;
          return (
            <li key={e.year}>
              <h3>{e.business.replace("Pakistan Tobacco Company (PTC)", "PTC")}</h3>
              <p>{e.brands.join(", ")}</p>
              <div className="tk-lane">
                <span
                  style={{ left: at(start), width: at(first + end - start) }}
                >
                  {start} to {end === now ? "today" : end}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* Truck: a painted Pakistani truck carries the page from the warehouse to the shop. */
export default function TruckDesign() {
  const board = useMemo(() => {
    const c = document.createElement("canvas");
    [c.width, c.height] = [960, 220];
    drawBoard(c.getContext("2d")!, 960, 220);
    return `url(${c.toDataURL()})`;
  }, []);
  const open = openNow(new Date());
  return (
    <div className="ds tk" style={{ "--board": board } as React.CSSProperties}>
      <link
        rel="stylesheet"
        precedence="default"
        href="https://fonts.googleapis.com/css2?family=Anek+Latin:wght@400..700&family=Lalezar&family=Noto+Nastaliq+Urdu:wght@700&display=swap"
      />
      <header className="tk-nav">
        <a href="#top">Muslim Traders</a>
        <nav aria-label="Main">
          <a href="#prices">Prices</a>
          <a href="#history">History</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>
      <main id="top">
        <section className="ds-track tk-track" data-track>
          <div className="ds-stage">
            <TruckScene />
          </div>
          <div className="ds-beats">
            <div className="tk-hero">
              <h1>
                <span>We stock</span> <span>Chakwal</span>
              </h1>
              <div className="tk-offer">
                <p>
                  Official PTC distributor for the city’s shops and wholesalers.
                </p>
                <a className="ds-button" href="#prices">
                  See the price list
                </a>
              </div>
            </div>
            <div className="tk-beat">
              <div>
                <h2>Loaded</h2>
                <p>
                  Stock comes from PTC-linked sources and waits in our warehouse
                  under controlled conditions.
                </p>
              </div>
            </div>
            <div className="tk-beat">
              <div>
                <h2>On the road</h2>
                <p>
                  Wholesalers and general stores buy in bulk at company-regulated
                  rates.
                </p>
              </div>
            </div>
            <div className="tk-beat">
              <div>
                <h2>On your shelf</h2>
                <p>
                  Our field team visits shops, takes orders and checks what is
                  running low.
                </p>
              </div>
            </div>
          </div>
        </section>
        <div className="tk-strip" aria-hidden="true" />
        <PriceBoard />
        <div className="tk-strip" aria-hidden="true" />
        <History />
        <section className="tk-owner">
          <blockquote>
            <p>
              “Our foundation was built in 1988 on a simple promise: unwavering
              reliability.”
            </p>
            <footer>
              Abdul Rauf Athar, Founder and Managing Director
            </footer>
          </blockquote>
        </section>
        <div className="tk-strip" aria-hidden="true" />
        <section id="contact" className="tk-contact">
          <h2>{open ? "We’re open. Call us" : "Closed now. Call us later"}</h2>
          <a className="tk-phone" href={TEL}>
            {PHONE}
          </a>
          <div className="tk-visit">
            <address>
              Mohallah Eid Gah
              <br />
              Chakwal, Pakistan
            </address>
            <dl>
              {hours.map(h => (
                <div key={h.day}>
                  <dt>{h.day}</dt>
                  <dd>{h.time}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="tk-leaving">
            <LeavingScene />
            <button type="button" className="ds-button" onClick={horn}>
              Sound the horn
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
