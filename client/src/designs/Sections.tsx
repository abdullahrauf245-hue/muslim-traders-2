import type { ReactNode } from "react";
import { openNow } from "./hours";
import { hours, operations, partners, PHONE, TEL } from "./parts";

const { retail, wholesale, stock, trade } = operations;
const ptc = partners[partners.length - 1];

/** Everything after the price list; `counter` sits beside the opening hours. */
export default function Sections({ counter }: { counter?: ReactNode }) {
  const open = openNow(new Date());
  return (
    <>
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
        {counter && <div className="lg-counter">{counter}</div>}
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
