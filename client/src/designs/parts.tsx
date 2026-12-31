import { Menu, X } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { priceData, timelineData, type PriceItem } from "@/data";
import "./designs.css";

export const PHONE = "+92 543 669062";
export const TEL = "tel:+92543669062";

export const partners = timelineData.map(e => ({
  ...e,
  name: e.business.replace(" (PTC)", ""),
}));

export const operations = {
  stock: {
    title: "Inventory and security",
    text: "Warehouse stock comes from PTC-linked production sources and is stored under controlled handling conditions.",
  },
  wholesale: {
    title: "Wholesale fulfillment",
    text: "We supply bulk inventory to smaller wholesalers and general stores in Chakwal at company-regulated rates.",
  },
  retail: {
    title: "Retail supply chain",
    text: "Our field representatives visit shops, take orders, check inventory and help keep shelves full.",
  },
  trade: {
    title: "Trade program support",
    text: "We run retail programs for shops, with performance-linked incentives and display standards.",
  },
};

export const hours = [
  { day: "Monday to Thursday", time: "7:30 AM – 7:30 PM" },
  { day: "Friday", time: "7:00 AM – 5:00 PM" },
  { day: "Saturday", time: "7:30 AM – 7:30 PM" },
  { day: "Sunday", time: "Closed" },
];

const rupees = (n: number) => Math.trunc(n).toLocaleString("en");

/** The four published figures for one product; "n/a" shows as a dash. */
export function rates(item: PriceItem) {
  const outer =
    item.category === "Cigarettes" ? item.rate / 5 : Number(item.unitRate);
  return [
    { label: "Outer rate", value: rupees(outer) },
    { label: "Rate", value: rupees(item.rate) },
    { label: "Wholesale, filer", value: item.wsFiler.replace("n/a", "–") },
    {
      label: "Wholesale, non-filer",
      value: item.wsNonFiler.replace("n/a", "–"),
    },
  ];
}

const designs = [
  { href: "/coin", label: "Coin" },
  { href: "/truck", label: "Truck" },
  { href: "/route", label: "Route" },
  { href: "/stock", label: "Stock" },
  { href: "/rates", label: "Rates" },
  { href: "/original", label: "Original" },
];

export function Page({
  theme,
  children,
}: {
  theme: "route" | "stock" | "rates";
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [path] = useLocation();
  const links = [
    { href: "#prices", label: "Price list" },
    { href: "#history", label: "History" },
    { href: "#owner", label: "Leadership" },
    { href: "#contact", label: "Contact" },
  ];
  return (
    <div className={`ds ds-${theme}`}>
      <header className="ds-nav">
        <a href="#top" className="ds-name">
          Muslim Traders
        </a>
        <nav id="ds-menu" data-open={open} aria-label="Main">
          {links.map(l => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
        </nav>
        <a className="ds-button ds-button-small" href={TEL}>
          Call the office
        </a>
        <button
          type="button"
          className="ds-burger"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="ds-menu"
          onClick={() => setOpen(o => !o)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </header>
      <main id="top">{children}</main>
      <footer className="ds-footer">
        <strong>Muslim Traders</strong>
        <span>Official PTC distributor, Mohallah Eid Gah, Chakwal</span>
        <a href={TEL}>{PHONE}</a>
      </footer>
      {/* Preview only: delete once a design is chosen */}
      {window.self === window.top && (
        <nav className="ds-switch" aria-label="Compare designs">
          {designs.map(d => (
            <Link
              key={d.href}
              href={d.href}
              aria-current={d.href === path ? "page" : undefined}
              onClick={() => scrollTo({ top: 0, behavior: "instant" })}
            >
              {d.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}

export type Category = "All" | PriceItem["category"];

export function CategoryPicker({
  value,
  onChange,
}: {
  value: Category;
  onChange: (c: Category) => void;
}) {
  return (
    <div className="ds-seg" role="group" aria-label="Category">
      {(["All", "Cigarettes", "Velo"] as const).map(c => (
        <button
          key={c}
          type="button"
          aria-pressed={c === value}
          onClick={() => onChange(c)}
        >
          {c}
        </button>
      ))}
    </div>
  );
}

export function PriceList() {
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState<Category>("All");
  const rows = useMemo(
    () =>
      priceData.filter(
        i =>
          (category === "All" || i.category === category) &&
          i.brand.toLowerCase().includes(term.trim().toLowerCase())
      ),
    [term, category]
  );
  return (
    <section id="prices" className="ds-section ds-prices">
      <div className="ds-prices-head">
        <h2>Price list</h2>
        <p>Rates in Pakistani rupees. Call us to confirm before you order.</p>
        <div className="ds-tools">
          <input
            type="search"
            aria-label="Search by brand"
            placeholder="Search by brand"
            value={term}
            onChange={e => setTerm(e.target.value)}
          />
          <CategoryPicker value={category} onChange={setCategory} />
        </div>
      </div>
      <p className="sr-only" role="status">
        {rows.length} products shown
      </p>
      {rows.length ? (
        <table>
          <thead>
            <tr>
              <th scope="col">Brand</th>
              {rates(rows[0]).map(r => (
                <th key={r.label} scope="col">
                  {r.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(item => (
              <tr key={item.brand}>
                <th scope="row">{item.brand}</th>
                {rates(item).map(r => (
                  <td key={r.label} data-label={r.label}>
                    {r.value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="ds-empty">
          <p>No brand matches “{term}”.</p>
          <button
            type="button"
            className="ds-button"
            onClick={() => {
              setTerm("");
              setCategory("All");
            }}
          >
            Show all brands
          </button>
        </div>
      )}
    </section>
  );
}

export function History() {
  return (
    <section id="history" className="ds-section ds-history">
      <h2>Four partnerships since 1988</h2>
      <ol>
        {timelineData.map(e => (
          <li key={e.year}>
            <p className="ds-years">
              {e.year} to {e.endYear.replace("Present", "today")}
            </p>
            <div>
              <h3>{e.business}</h3>
              <p>{e.brands.join(", ")}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Network() {
  return (
    <section className="ds-section ds-network">
      <h2>Part of PTC’s network across Pakistan</h2>
      <dl>
        <div>
          <dd>400,000+</dd>
          <dt>retail stores</dt>
        </div>
        <div>
          <dd>375+</dd>
          <dt>exclusive distributors, and we are one of them</dt>
        </div>
      </dl>
    </section>
  );
}

export function Operations() {
  return (
    <section className="ds-section ds-ops">
      <h2>What we do every working day</h2>
      <dl>
        {Object.values(operations).map(o => (
          <div key={o.title}>
            <dt>{o.title}</dt>
            <dd>{o.text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Owner() {
  return (
    <section id="owner" className="ds-section ds-owner">
      <blockquote>
        <p>
          “Our foundation was built in 1988 on a simple promise: unwavering
          reliability.”
        </p>
        <footer>
          <strong>Abdul Rauf Athar</strong>
          <span>Founder and Managing Director</span>
        </footer>
      </blockquote>
    </section>
  );
}

export function Brands() {
  return (
    <section className="ds-section ds-brands">
      <h2>PTC brands we supply</h2>
      <ul>
        {timelineData[timelineData.length - 1].brands.map(b => (
          <li key={b}>{b}</li>
        ))}
      </ul>
    </section>
  );
}

export function Contact() {
  return (
    <section id="contact" className="ds-section ds-contact">
      <div>
        <h2>Call or visit us in Chakwal</h2>
        <a className="ds-phone" href={TEL}>
          {PHONE}
        </a>
        <address>Mohallah Eid Gah, Chakwal, Pakistan</address>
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
  );
}
