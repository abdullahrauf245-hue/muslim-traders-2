import { openNow } from "./hours";
import { hours, MAP, operations, partners, PHONE, TEL } from "./parts";

const { retail, wholesale, stock, trade } = operations;
const ptc = partners[partners.length - 1];

/** Everything after the price list. */
export default function Sections() {
  // The page is also written at build time, when the hour means nothing
  const open = import.meta.env.SSR ? null : openNow(new Date());
  return (
    <>
      <section className="lg-ops">
        <h2>What we do for your shop</h2>
        <p>
          Muslim Traders is the official PTC distributor in Chakwal, in business
          since 1988.
        </p>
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
          <h2>
            {open === null
              ? "Call or visit us"
              : open
                ? "We’re open now"
                : "We’re closed right now"}
          </h2>
          <a className="lg-phone" href={TEL}>
            {PHONE}
          </a>
          <address>
            Mohallah Eid Gah, Chakwal, Pakistan
            <a href={MAP}>Get directions on Google Maps</a>
          </address>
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
    </>
  );
}
