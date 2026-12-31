import { timelineData } from "@/data";
import {
  Brands,
  Contact,
  Network,
  Operations,
  Owner,
  Page,
  PriceList,
} from "./parts";
import StockScene from "./StockScene";

/* Stock: the warehouse at night. Every carton is one year of a partnership. */
export default function StockDesign() {
  return (
    <Page theme="stock">
      <link
        rel="stylesheet"
        precedence="default"
        href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Big+Shoulders+Stencil:wght@600..900&display=swap"
      />
      <section className="ds-track" data-track>
        <div className="ds-stage">
          <StockScene />
        </div>
        <div className="ds-beats">
          <div className="ds-beat ds-hero">
            <h1>In stock since 1988</h1>
            <p>
              Muslim Traders distributes for PTC in Chakwal. Each carton here is
              one year with a company we have served.
            </p>
            <a className="ds-button" href="#prices">
              See the price list
            </a>
          </div>
          {timelineData.map((e, i) => (
            <div
              className="ds-beat"
              key={e.year}
              id={i ? undefined : "history"}
            >
              <div className="ds-note">
                <p className="ds-years">
                  {e.year} to {e.endYear.replace("Present", "today")}
                </p>
                <h2>{e.business}</h2>
                <p>{e.brands.join(", ")}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <Operations />
      <Owner />
      <PriceList />
      <Network />
      <Brands />
      <Contact />
    </Page>
  );
}
