import { timelineData, type PriceItem } from "@/data";

export const PHONE = "+92 543 669062";
export const TEL = "tel:+92543669062";
/** The shop's Google Business Profile. */
export const MAP = "https://www.google.com/maps?cid=3984977040864506281";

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
