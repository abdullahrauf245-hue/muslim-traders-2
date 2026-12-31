import { useMemo, useState, type ReactNode } from "react";
import { priceData } from "@/data";
import { CategoryPicker, PHONE, rates, TEL, type Category } from "./parts";
import "./priceboard.css";

/** Digits that roll to their new value, like a pump meter. */
function Rolling({ value }: { value: string }) {
  const chars = value.split("");
  return (
    <span className="pb-roll" aria-hidden="true">
      {chars.map((ch, i) => (
        // Keyed from the right so units stay units when the length changes
        <span key={chars.length - i} className={/\d/.test(ch) ? "pb-digit" : ""}>
          {/\d/.test(ch) ? (
            <span style={{ translate: `0 ${-10 * Number(ch)}%` }}>
              {"0123456789".split("").map(d => (
                <span key={d}>{d}</span>
              ))}
            </span>
          ) : (
            ch
          )}
        </span>
      ))}
    </span>
  );
}

/** The price list: pick a brand and a price type, read the figure large. */
export default function PriceBoard({
  art,
}: {
  /** Drawn above the figure; gets the shown price in rupees, or null if there is none. */
  art?: (rupees: number | null) => ReactNode;
}) {
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState<Category>("All");
  const [picked, setPicked] = useState(priceData[0]);
  const [figure, setFigure] = useState(1);
  const rows = useMemo(
    () =>
      priceData.filter(
        i =>
          (category === "All" || i.category === category) &&
          i.brand.toLowerCase().includes(term.trim().toLowerCase())
      ),
    [term, category]
  );
  const figures = rates(picked);
  const shown = figures[figure];
  return (
    <section id="prices" className="pb-prices">
      <div className="pb-board">
        {art?.(/\d/.test(shown.value) ? Number(shown.value.replace(/,/g, "")) : null)}
        <h2>{picked.brand}</h2>
        <p className="pb-big">
          <span>Rs</span>
          <Rolling value={shown.value} />
          <span className="sr-only" role="status">
            {picked.brand}, {shown.label}:{" "}
            {/\d/.test(shown.value) ? `${shown.value} rupees` : "no price listed"}
          </span>
        </p>
        <div className="pb-figures" role="group" aria-label="Price type">
          {figures.map((f, i) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={i === figure}
              onClick={() => setFigure(i)}
            >
              <span>{f.label}</span>
              <strong>{f.value}</strong>
            </button>
          ))}
        </div>
        <p className="pb-confirm">
          Call to confirm before you order: <a href={TEL}>{PHONE}</a>
        </p>
      </div>
      <div className="pb-list">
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
        <ul aria-label={`Brands, ${shown.label}`}>
          {rows.map(item => (
            <li key={item.brand}>
              <button
                type="button"
                aria-pressed={item === picked}
                onClick={() => setPicked(item)}
              >
                <span>{item.brand}</span>
                <strong>{rates(item)[figure].value}</strong>
              </button>
            </li>
          ))}
        </ul>
        {!rows.length && (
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
      </div>
    </section>
  );
}
