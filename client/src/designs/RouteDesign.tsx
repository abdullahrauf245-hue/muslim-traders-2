import {
  Brands,
  Contact,
  History,
  Network,
  operations,
  Owner,
  Page,
  PriceList,
} from "./parts";
import RouteScene from "./RouteScene";

const { stock, wholesale, retail, trade } = operations;

/* Route: a model town in daylight. Scrolling follows stock from warehouse to shop. */
export default function RouteDesign() {
  return (
    <Page theme="route">
      <link
        rel="stylesheet"
        precedence="default"
        href="https://fonts.googleapis.com/css2?family=Gabarito:wght@500..800&family=Hanken+Grotesk:wght@400..700&display=swap"
      />
      <section className="ds-track" data-track>
        <div className="ds-stage">
          <RouteScene />
        </div>
        <div className="ds-beats">
          <div className="ds-beat ds-hero">
            <h1>From our warehouse to the shops of Chakwal</h1>
            <p>
              Muslim Traders is the official PTC distributor in Chakwal, in
              business since 1988.
            </p>
            <a className="ds-button" href="#prices">
              See the price list
            </a>
          </div>
          {[stock, wholesale, retail, trade].map(o => (
            <div className="ds-beat" key={o.title}>
              <div className="ds-note">
                <h2>{o.title}</h2>
                <p>{o.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <PriceList />
      <History />
      <Network />
      <Owner />
      <Brands />
      <Contact />
    </Page>
  );
}
