import { openDB } from "idb";
export type Product = { name: string; price: number; min: number };
export type Contact = { name: string; phone: string };
export type Batch = {
  name: string;
  batch: string;
  expiry: string;
  qty: number;
  cost: number;
};
export type Line = { name: string; batch: string; qty: number; price: number };
export type Order = { id: string; date: string; party: string; lines: Line[] };
export function empty() {
  return {
    rev: 0,
    products: [] as Product[],
    batches: [] as Batch[],
    customers: [] as Contact[],
    suppliers: [] as Contact[],
    sales: [] as Order[],
    purchases: [] as Order[],
  };
}
export type Store = ReturnType<typeof empty>;
export const day = (offset = 0) =>
  new Date(Date.now() + 5 * 3600000 + offset * 86400000)
    .toISOString()
    .slice(0, 10);
export function check(ok: unknown, msg: string): asserts ok {
  if (!ok) throw Error(msg);
}
export function unique(list: { name: string }[], name: string) {
  check(
    name.trim() &&
      !list.some((x) => x.name.toLowerCase() === name.toLowerCase()),
    "Enter a unique name",
  );
}
export const total = (lines: Line[]) =>
  lines.reduce((s, l) => s + l.qty * l.price, 0);
export const money = (n: number) =>
  "PKR " +
  (n / 100).toLocaleString("en-PK", { minimumFractionDigits: n % 100 ? 2 : 0 });
export function amount(v: string) {
  check(
    /^\d+(\.\d{1,2})?$/.test(v) && +v > 0 && +v <= 10000000,
    "Enter a valid positive PKR amount",
  );
  return Math.round(+v * 100);
}
function quantity(q: number) {
  check(
    Number.isInteger(q) && q > 0 && q <= 100000,
    "Enter 1–100,000 whole units",
  );
}
export function receive(s: Store, b: Batch, party: string) {
  quantity(b.qty);
  check(
    s.suppliers.some((x) => x.name === party) &&
      s.products.some((x) => x.name === b.name),
    "Add a product and supplier first",
  );
  check(
    b.batch.trim() &&
      b.expiry >= day() &&
      Number.isSafeInteger(b.cost) &&
      b.cost > 0,
    "Check batch number, cost and expiry",
  );
  const old = s.batches.find((x) => x.name === b.name && x.batch === b.batch);
  if (old) {
    check(
      old.expiry === b.expiry && old.cost === b.cost,
      "Existing batch has a different expiry or cost",
    );
    old.qty += b.qty;
  } else s.batches.push({ ...b });
  s.purchases.unshift({
    id: "PO-" + (1001 + s.purchases.length),
    date: day(),
    party,
    lines: [{ name: b.name, batch: b.batch, qty: b.qty, price: b.cost }],
  });
}
export function sell(s: Store, lines: Line[], party: string) {
  check(
    lines.length && Number.isSafeInteger(total(lines)),
    "Check sale total and add items",
  );
  const stock = structuredClone(s.batches);
  for (const l of lines) {
    quantity(l.qty);
    const b = stock.find((x) => x.name === l.name && x.batch === l.batch);
    check(
      b && b.qty >= l.qty && b.expiry >= day(),
      "Insufficient or expired stock for " + l.name,
    );
    check(
      s.products.some((p) => p.name === l.name && p.price === l.price),
      "Check product price",
    );
    b.qty -= l.qty;
  }
  s.batches = stock;
  s.sales.unshift({
    id: "INV-" + (1001 + s.sales.length),
    date: day(),
    party,
    lines: structuredClone(lines),
  });
  return s.sales[0];
}
export function demo() {
  const s = empty();
  s.customers = [
    "Demo Dairy Farm",
    "Sample Pet Clinic",
    "Example Livestock",
  ].map((name) => ({ name, phone: "" }));
  s.suppliers = [{ name: "Demo Vet Supply", phone: "" }];
  const names = [
    "Calcium Plus 1L",
    "Vet Multivitamin",
    "Pet Shampoo 250ml",
    "Mineral Mix 1kg",
    "Puppy Feed 2kg",
    "Digital Thermometer",
    "Cattle Feed 10kg",
    "Grooming Brush",
  ];
  names.forEach((name, i) => {
    const price = [1250, 850, 650, 1500, 2400, 950, 3200, 550][i] * 100;
    s.products.push({ name, price, min: 10 });
    receive(
      s,
      {
        name,
        batch: "B-" + (230 + i),
        expiry: day([130, 16, 70, 24, 185, 400, 90, 300][i]),
        qty: 100,
        cost: (price * 0.7) | 0,
      },
      s.suppliers[0].name,
    );
    s.purchases[0].date = day(-35);
  });
  for (let i = 0; i < 30; i++) {
    const p = s.products[i % 8];
    const sale = sell(
      s,
      [
        {
          name: p.name,
          batch: s.batches[i % 8].batch,
          qty: [5, 9, 4, 7, 6, 8, 5][i % 7],
          price: p.price,
        },
      ],
      s.customers[i % 3].name,
    );
    sale.date = day(i - 29);
  }
  for (const i of [0, 2]) {
    const b = s.batches[i];
    const qty = b.qty - 4 - i;
    b.qty -= qty;
    s.purchases[7 - i].lines[0].qty -= qty;
  }
  return s;
}
export async function persist(key: string, next?: Store) {
  const db = await openDB("vetstore", 1, {
    upgrade(db) {
      db.createObjectStore("stores");
    },
  });
  try {
    const tx = db.transaction("stores", "readwrite");
    const old: Store | undefined = await tx.store.get(key);
    check(
      !next || next.rev === old?.rev,
      "Store changed in another tab. Reload before continuing.",
    );
    const data = next
      ? { ...next, rev: next.rev + 1 }
      : (old ?? (key === "Demo" ? demo() : empty()));
    if (next || !old) await tx.store.put(data, key);
    await tx.done;
    return data as Store;
  } finally {
    db.close();
  }
}
