import { useMemo, useState } from "react";
import { priceData, type PriceItem } from "@/data";
import {
  Brands,
  CategoryPicker,
  Contact,
  History,
  Network,
  Operations,
  Owner,
  Page,
  PriceList,
  rates,
  type Category,
} from "./parts";
import RatesScene from "./RatesScene";

/* Rates: the price list as solid blocks you can turn, filter and pick from. */
export default function RatesDesign() {
  const [category, setCategory] = useState<Category>("All");
  const [selected, setSelected] = useState<PriceItem>(priceData[3]);
  const visible = useMemo(
    () => priceData.filter(i => category === "All" || i.category === category),
    [category]
  );
  const choose = (c: Category) => {
    setCategory(c);
    if (c !== "All" && selected.category !== c)
      setSelected(priceData.find(i => i.category === c)!);
  };
  return (
    <Page theme="rates">
      <link
        rel="stylesheet"
        precedence="default"
        href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap"
      />
      <section className="rates-hero">
        <div className="rates-copy">
          <h1>Every rate on one board</h1>
          <p>
            Muslim Traders is the official PTC distributor in Chakwal. Pick a
            block to see its price.
          </p>
          <CategoryPicker value={category} onChange={choose} />
          <div className="rates-read">
            <label htmlFor="rates-brand">Brand</label>
            <select
              id="rates-brand"
              value={selected.brand}
              onChange={e =>
                setSelected(priceData.find(i => i.brand === e.target.value)!)
              }
            >
              {visible.map(i => (
                <option key={i.brand}>{i.brand}</option>
              ))}
            </select>
            <dl aria-live="polite">
              {rates(selected).map(r => (
                <div key={r.label}>
                  <dt>{r.label}</dt>
                  <dd>{r.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <div className="rates-board">
          <RatesScene
            visible={visible}
            selected={selected}
            onSelect={setSelected}
          />
          <p>Rates in rupees. Block height is to scale. Drag to turn.</p>
        </div>
      </section>
      <Operations />
      <History />
      <PriceList />
      <Owner />
      <Network />
      <Brands />
      <Contact />
    </Page>
  );
}
