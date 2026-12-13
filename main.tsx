import { useEffect, useState, type ReactNode, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  PawPrint,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  Users,
  Store as Shop,
  ChartColumn,
  Plus,
  CalendarDays,
  ArrowRight,
  TriangleAlert,
  Clock3,
  ReceiptText,
  Wallet,
  Printer,
  X,
  Menu,
  Database,
} from "lucide-react";
import {
  day,
  total,
  money,
  amount,
  unique,
  receive,
  sell,
  persist,
  check,
  type Store,
  type Order,
  type Line,
} from "./store";
import "@fontsource-variable/inter/index.css";
import "./style.css";

const pages = [
  "Dashboard",
  "Inventory",
  "Point of sale",
  "Purchases",
  "Customers",
  "Suppliers",
  "Reports",
];
const icons = [
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  Users,
  Shop,
  ChartColumn,
];
function Table({ heads, rows }: { heads: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table>
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="p-6">No records yet</p>}
    </div>
  );
}
function field(
  label: string,
  name: string,
  type = "text",
  min?: number | string,
  max?: number,
  step = 1,
  value?: string | number,
) {
  return (
    <label>
      {label}
      <input
        defaultValue={value}
        readOnly={name === "name" && !!value}
        name={name}
        type={type}
        min={min}
        max={max}
        step={step}
        required={name !== "phone"}
        pattern={type === "tel" ? "[+0-9 ]{7,18}" : undefined}
        maxLength={60}
      />
    </label>
  );
}
function choose(label: string, name: string, options: string[]) {
  return (
    <label>
      {label}
      <select required name={name}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
function Chart({ s }: { s: Store }) {
  const [days, set] = useState(7);
  const dates = Array.from({ length: days }, (_, i) => day(i - days + 1));
  const values = dates.map(
    (d) =>
      s.sales.reduce((a, o) => a + (o.date === d ? total(o.lines) : 0), 0) /
      100,
  );
  const step = Math.max(1, Math.ceil(Math.max(...values) / 4000)) * 1000;
  const points = values.map((v, i) => [
    (i * 600) / (days - 1),
    180 - (45 * v) / step,
  ]);
  const path = points
    .map(([x, y], i) => {
      if (!i) return "M0 " + y;
      const [px, py] = points[i - 1],
        mid = (x + px) / 2;
      return "C" + mid + " " + py + " " + mid + " " + y + " " + x + " " + y;
    })
    .join(" ");
  return (
    <section className="p-5">
      <div className="flex justify-between items-center">
        <h2>Sales overview</h2>
        <select
          className="period"
          value={days}
          onChange={(e) => set(+e.target.value)}
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </select>
      </div>
      <p className="text-xs mt-2">Revenue in PKR</p>
      <div className="relative ml-11 mt-6 mr-3 mb-8 h-44">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="gridline" style={{ bottom: i * 25 + "%" }}>
            <span>{i ? (i * step) / 1000 + "k" : 0}</span>
          </div>
        ))}
        <svg
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
          className="absolute w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id="shade" x2="0" y2="1">
              <stop stopColor="#14b893" stopOpacity=".25" />
              <stop offset="1" stopColor="#14b893" stopOpacity=".02" />
            </linearGradient>
          </defs>
          <path fill="url(#shade)" d={path + " L600 180 H0 Z"} />
          <path
            d={path}
            stroke="#05977b"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
            fill="none"
          />
        </svg>
        {points.map(([x, y], i) => (
          <div
            key={i}
            style={{ left: x / 6 + "%" }}
            className="absolute h-full"
          >
            <i
              title={dates[i] + " · " + money(Math.round(values[i] * 100))}
              style={{ top: y / 1.8 + "%" }}
            />
            {(days === 7 || i % 6 === 0) && (
              <small>
                {new Date(dates[i] + "T12:00").toLocaleDateString(
                  "en-GB",
                  days === 7
                    ? { weekday: "short" }
                    : { day: "numeric", month: "short" },
                )}
              </small>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
function App() {
  const mode = location.hash === "#live" ? "Live" : "Demo";
  const [data, set] = useState<Store>(),
    [page, go] = useState(0),
    [error, fail] = useState(""),
    [busy, lock] = useState(false),
    [menu, toggle] = useState(false),
    [invoice, show] = useState<Order>(),
    [cart, update] = useState<Line[]>([]),
    [query, search] = useState("");
  const [, refresh] = useState(0);
  useEffect(() => {
    persist(mode)
      .then(set)
      .catch((e) => fail(e.message));
    const timer = setInterval(() => refresh(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const [editing, edit] = useState("");
  if (!data) return <p>{error || "Opening store…"}</p>;
  const s = data;
  const stock = (name: string) =>
    s.batches.reduce(
      (a, b) => a + (b.name === name && b.expiry >= day() ? b.qty : 0),
      0,
    );
  const low = s.products.filter((p) => stock(p.name) <= p.min);
  const soon = s.batches
    .filter((b) => b.qty && b.expiry <= day(30))
    .sort((a, b) => a.expiry.localeCompare(b.expiry));
  const today = s.sales.filter((o) => o.date === day());
  const revenue = (orders: Order[]) =>
    orders.reduce((a, o) => a + total(o.lines), 0);
  const available = s.batches
    .filter((b) => b.qty && b.expiry >= day())
    .sort((a, b) => a.expiry.localeCompare(b.expiry));
  function nav(n: number) {
    edit("");
    go(n);
    fail("");
    toggle(false);
    window.scrollTo(0, 0);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form),
      get = (k: string) => String(f.get(k) ?? "").trim();
    const next = structuredClone(s),
      name = get("name"),
      qty = +get("qty"),
      party = get("party");
    lock(true);
    fail("");
    try {
      let receipt: Order | undefined;
      if (page === 1) {
        const product = { name, price: amount(get("price")), min: +get("min") };
        if (editing) {
          check(
            !cart.some((l) => l.name === editing),
            "Remove this product from the current bill before editing",
          );
          next.products[next.products.findIndex((p) => p.name === editing)] =
            product;
        } else {
          unique(next.products, name);
          next.products.push(product);
        }
      } else if (page === 3)
        receive(
          next,
          {
            name,
            qty,
            batch: get("batch").toUpperCase(),
            cost: amount(get("cost")),
            expiry: get("expiry"),
          },
          party,
        );
      else if (page === 2) receipt = sell(next, cart, party);
      else {
        const list = page === 4 ? next.customers : next.suppliers;
        if (!editing) unique(list, name);
        check(
          page !== 4 || name.toLowerCase() !== "walk-in",
          "Walk-in is reserved",
        );
        const phone = get("phone");
        check(
          !phone || /^\+?\d{7,15}$/.test(phone.replaceAll(" ", "")),
          "Check phone number",
        );
        if (editing) list.find((c) => c.name === editing)!.phone = phone;
        else list.push({ name, phone });
      }
      set(await persist(mode, next));
      form.reset();
      edit("");
      if (receipt) {
        update([]);
        show(receipt);
      }
    } catch (err) {
      fail((err as Error).message);
    } finally {
      lock(false);
    }
  }
  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      b = available[Number(f.get("item"))];
    if (!b) return;
    const qty = Number(f.get("qty"));
    const old = cart.find((l) => l.name === b.name && l.batch === b.batch);
    if (qty + (old?.qty || 0) > Math.min(b.qty, 100000))
      return fail("Quantity exceeds available stock or line limit");
    fail("");
    update(
      old
        ? cart.map((l) => (l === old ? { ...l, qty: l.qty + qty } : l))
        : [
            ...cart,
            {
              name: b.name,
              batch: b.batch,
              qty,
              price: s.products.find((p) => p.name === b.name)!.price,
            },
          ],
    );
  }
  const orders = (list: Order[]) => (
    <Table
      heads={["Invoice", "Date", "Customer", "Items", "Amount", ""]}
      rows={list.map((o) => [
        <button onClick={() => show(o)}>{o.id}</button>,
        o.date,
        o.party,
        o.lines.reduce((a, l) => a + l.qty, 0),
        money(total(o.lines)),
        <button aria-label="View invoice" onClick={() => show(o)}>
          <Printer size={17} />
        </button>,
      ])}
    />
  );
  const batches = (
    <Table
      heads={["Product", "Batch", "Expiry", "Units", "Cost / unit", "Status"]}
      rows={s.batches
        .filter(
          (b) =>
            (b.name + " " + b.batch)
              .toLowerCase()
              .includes(query.toLowerCase()) || page === 6,
        )
        .map((b) => [
          b.name,
          b.batch,
          b.expiry,
          b.qty,
          money(b.cost),
          b.qty === 0
            ? "Empty"
            : b.expiry < day()
              ? "Expired"
              : b.expiry <= day(30)
                ? "Expires soon"
                : "Available",
        ])}
    />
  );
  const lines = (list: Line[], edit = false) => (
    <Table
      heads={[
        "Product",
        "Batch",
        "Qty",
        "Unit price",
        "Subtotal",
        ...(edit ? [""] : []),
      ]}
      rows={list.map((l) => [
        l.name,
        l.batch,
        l.qty,
        money(l.price),
        money(l.price * l.qty),
        ...(edit
          ? [
              <button
                aria-label="Remove"
                onClick={() => update(cart.filter((x) => x !== l))}
              >
                <X />
              </button>,
            ]
          : []),
      ])}
    />
  );
  const contacts = page === 4 ? s.customers : s.suppliers;
  const alerts = [
    ...low.map((p) => [p.name, "Low stock", stock(p.name) + " left"]),
    ...soon.map((b) => [
      b.name,
      b.expiry < day() ? "Expired" : "Expiring soon",
      b.expiry,
    ]),
  ];
  const product = s.products.find((p) => p.name === editing);
  const contact = contacts.find((c) => c.name === editing);
  const editButton = (name: string) => (
    <button
      disabled={busy}
      onClick={() => {
        edit(name);
        fail("");
        window.scrollTo(0, 0);
      }}
    >
      Edit
    </button>
  );
  const cancel = editing && (
    <button type="button" onClick={() => edit("")}>
      Cancel
    </button>
  );
  return (
    <>
      {menu && (
        <div
          className="fixed inset-0 bg-black/30 z-10"
          onClick={() => toggle(false)}
        />
      )}
      <aside className={menu ? "open" : ""}>
        <div className="brand">
          <PawPrint fill="currentColor" />
          VetStore <b>PRO</b>
        </div>
        <nav>
          {pages.map((p, i) => {
            const Icon = icons[i];
            return (
              <button
                key={p}
                className={i === page ? "active" : ""}
                onClick={() => nav(i)}
              >
                <Icon />
                {p}
              </button>
            );
          })}
        </nav>
        <div className="mt-auto p-3">
          <p className="flex gap-2 items-center text-sm">
            <Database />
            {mode} store
          </p>
          <button
            className="mt-3 text-xs"
            onClick={() => {
              location.hash = mode === "Demo" ? "live" : "demo";
              location.reload();
            }}
          >
            Switch to {mode === "Demo" ? "live" : "demo"} store <ArrowRight />
          </button>
        </div>
      </aside>
      <main>
        <header>
          <button
            className="lg:hidden"
            aria-label="Menu"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <span className="flex gap-2 items-center">
            <CalendarDays />
            {new Date(day() + "T12:00").toLocaleDateString("en-GB", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </span>
          <span className="ml-auto badge">{mode} store</span>
          <b className="avatar">VS</b>
        </header>
        <article key={page}>
          <div className="flex justify-between gap-2 items-center">
            <div>
              <h1>{pages[page]}</h1>
              {page === 0 && (
                <p>Here’s what’s happening in your store today.</p>
              )}
            </div>
            {page !== 2 && (
              <button className="primary shrink-0" onClick={() => nav(2)}>
                <Plus /> New sale
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className="text-red-700 bg-red-50 p-3">
              {error}
            </p>
          )}
          {page === 0 && (
            <>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                {[Wallet, ReceiptText, Package, TriangleAlert].map(
                  (Icon, i) => (
                    <section className="metric" key={i}>
                      <div className="flex items-center gap-3">
                        <Icon />
                        {
                          [
                            "Today’s sales",
                            "Invoices today",
                            "Total products",
                            "Low stock",
                          ][i]
                        }
                      </div>
                      <strong>
                        {
                          [
                            money(revenue(today)),
                            today.length,
                            s.products.length,
                            low.length,
                          ][i]
                        }
                      </strong>
                    </section>
                  ),
                )}
              </div>
              <div className="grid xl:grid-cols-[1.65fr_1fr] gap-5">
                <Chart s={s} />
                <section>
                  <div className="title">
                    <h2>
                      Stock alerts{" "}
                      <span className="badge">{alerts.length}</span>
                    </h2>
                    <button onClick={() => nav(1)}>
                      Inventory <ArrowRight />
                    </button>
                  </div>
                  <div className="max-h-64 overflow-auto">
                    {alerts.map(([name, status, value], i) => (
                      <div className="alert" key={i}>
                        {i < low.length ? <TriangleAlert /> : <Clock3 />}
                        <div>
                          <b>{name}</b>
                          <p>{status}</p>
                        </div>
                        <span className="ml-auto">{value}</span>
                      </div>
                    ))}
                    {!alerts.length && <p className="p-5">No stock alerts</p>}
                  </div>
                </section>
              </div>
              <section>
                <div className="title">
                  <h2>Recent sales</h2>
                  <button onClick={() => nav(6)}>
                    View all <ArrowRight />
                  </button>
                </div>
                {orders(s.sales.slice(0, 5))}
              </section>
            </>
          )}
          {page === 1 && (
            <>
              <section>
                <h2 className="title">
                  {editing ? "Edit product" : "Add product"}
                </h2>
                <form key={editing} onSubmit={submit}>
                  {field(
                    "Product name",
                    "name",
                    "text",
                    undefined,
                    undefined,
                    1,
                    editing,
                  )}
                  {field(
                    "Sale price (PKR)",
                    "price",
                    "number",
                    0.01,
                    10000000,
                    0.01,
                    product && product.price / 100,
                  )}
                  {field(
                    "Low stock threshold",
                    "min",
                    "number",
                    0,
                    100000,
                    1,
                    product?.min,
                  )}
                  <button disabled={busy} className="primary">
                    {editing ? "Save changes" : "Add product"}
                  </button>
                  {cancel}
                </form>
              </section>
              <section>
                <div className="title flex-wrap gap-3">
                  <input
                    placeholder="Search product or batch"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                  <button onClick={() => nav(3)}>
                    Receive stock <ArrowRight />
                  </button>
                </div>
                <Table
                  heads={[
                    "Product",
                    "Sale price",
                    "Available",
                    "Alert at",
                    "Status",
                    "",
                  ]}
                  rows={s.products
                    .filter((p) =>
                      p.name.toLowerCase().includes(query.toLowerCase()),
                    )
                    .map((p) => [
                      p.name,
                      money(p.price),
                      stock(p.name),
                      p.min,
                      low.includes(p) ? "Low stock" : "In stock",
                      editButton(p.name),
                    ])}
                />
              </section>
              <section>
                <h2 className="title">Stock by batch</h2>
                {batches}
              </section>
            </>
          )}
          {page === 3 && (
            <>
              <section>
                <h2 className="title">Receive a batch</h2>
                {s.products.length && s.suppliers.length ? (
                  <form onSubmit={submit}>
                    {choose(
                      "Supplier",
                      "party",
                      s.suppliers.map((x) => x.name),
                    )}
                    {choose(
                      "Product",
                      "name",
                      s.products.map((x) => x.name),
                    )}
                    {field("Batch number", "batch")}
                    {field("Expiry", "expiry", "date", day())}
                    {field("Units", "qty", "number", 1, 100000)}
                    {field(
                      "Unit cost (PKR)",
                      "cost",
                      "number",
                      0.01,
                      10000000,
                      0.01,
                    )}
                    <button disabled={busy} className="primary">
                      Save purchase
                    </button>
                  </form>
                ) : (
                  <p className="p-5">
                    First add a product in Inventory and a supplier in
                    Suppliers.
                  </p>
                )}
              </section>
              <section>
                <h2 className="title">Purchase history</h2>
                <Table
                  heads={[
                    "Order",
                    "Date",
                    "Supplier",
                    "Product",
                    "Batch",
                    "Units",
                    "Total",
                  ]}
                  rows={s.purchases.map((o) => [
                    o.id,
                    o.date,
                    o.party,
                    o.lines[0].name,
                    o.lines[0].batch,
                    o.lines[0].qty,
                    money(total(o.lines)),
                  ])}
                />
              </section>
            </>
          )}
          {(page === 4 || page === 5) && (
            <>
              <section>
                <form key={editing} onSubmit={submit}>
                  {field(
                    "Name",
                    "name",
                    "text",
                    undefined,
                    undefined,
                    1,
                    editing,
                  )}
                  {field(
                    "Phone (optional)",
                    "phone",
                    "tel",
                    undefined,
                    undefined,
                    1,
                    contact?.phone,
                  )}
                  <button className="primary" disabled={busy}>
                    {editing
                      ? "Save changes"
                      : page === 4
                        ? "Add customer"
                        : "Add supplier"}
                  </button>
                  {cancel}
                </form>
              </section>
              <section>
                <Table
                  heads={["Name", "Phone", "Transactions", "Total", ""]}
                  rows={contacts.map((c) => {
                    const history = (page === 4 ? s.sales : s.purchases).filter(
                      (o) => o.party === c.name,
                    );
                    return [
                      c.name,
                      c.phone || "—",
                      history.length,
                      money(revenue(history)),
                      editButton(c.name),
                    ];
                  })}
                />
              </section>
            </>
          )}
          {page === 2 && (
            <section>
              <h2 className="title">New sale</h2>
              {available.length ? (
                <form onSubmit={add}>
                  <label>
                    Product · batch · expiry · stock
                    <select name="item">
                      {available.map((b, i) => (
                        <option value={i} key={i}>
                          {b.name} · {b.batch} · {b.expiry} · {b.qty} left
                        </option>
                      ))}
                    </select>
                  </label>
                  {field("Quantity", "qty", "number", 1, 100000)}
                  <button className="primary">Add to bill</button>
                </form>
              ) : (
                <p className="p-5">Receive stock in Purchases to begin.</p>
              )}
              {lines(cart, true)}
              <form onSubmit={submit}>
                {choose("Customer", "party", [
                  "Walk-in",
                  ...s.customers.map((x) => x.name),
                ])}
                <h2>Total {money(total(cart))}</h2>
                <button className="primary" disabled={busy || !cart.length}>
                  Complete sale
                </button>
              </form>
            </section>
          )}
          {page === 6 && (
            <>
              <section>
                <div className="title flex-wrap">
                  <h2>All sales · {money(revenue(s.sales))}</h2>
                  {s.sales.length} invoices
                </div>
                {orders(s.sales)}
              </section>
              <section>
                <h2 className="title">
                  Available stock at cost ·{" "}
                  {money(available.reduce((a, b) => a + b.qty * b.cost, 0))}
                </h2>
                {batches}
              </section>
            </>
          )}
        </article>
      </main>
      {invoice && (
        <div className="overlay">
          <section role="dialog" aria-label="Invoice">
            <div className="title">
              <h2>VetStore Pro · {mode} store</h2>
              <button aria-label="Close" onClick={() => show(undefined)}>
                <X />
              </button>
            </div>
            <div className="p-5">
              <h1>{invoice.id}</h1>
              {invoice.date} · {invoice.party}
            </div>
            {lines(invoice.lines)}
            <div className="title">
              <h2>Total {money(total(invoice.lines))}</h2>
              <button className="primary" onClick={() => window.print()}>
                <Printer /> Print
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
