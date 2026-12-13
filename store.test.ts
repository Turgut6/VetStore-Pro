import "fake-indexeddb/auto";
import { it, expect } from "vitest";
import {
  amount,
  day,
  empty,
  receive,
  sell,
  persist,
  total,
  unique,
  demo,
} from "./store";
function setup() {
  const s = empty();
  s.products.push({ name: "Feed", min: 2, price: 1050 });
  s.suppliers.push({ name: "Supply", phone: "" });
  const batch = { name: "Feed", batch: "A", expiry: day(1), qty: 5, cost: 500 };
  receive(s, batch, "Supply");
  return { s, batch, line: { name: "Feed", batch: "A", qty: 2, price: 1050 } };
}
it("calculates in paisa and rejects invalid amounts", () => {
  expect(amount("1.01") + amount("2.02")).toBe(303);
  for (const bad of ["", "0", "-2", "1.234", "NaN"])
    expect(() => amount(bad)).toThrow();
});
it("prevents blank or duplicate names", () => {
  const { s } = setup();
  for (const name of ["  ", "FEED"])
    expect(() => unique(s.products, name)).toThrow();
});
it("restocks matching batches and rejects conflicting receipts", () => {
  const { s, batch } = setup();
  receive(s, batch, "Supply");
  expect(s.batches[0].qty).toBe(10);
  expect(total(s.purchases[0].lines)).toBe(2500);
  expect(() => receive(s, { ...batch, cost: 999 }, "Supply")).toThrow();
  expect(s.purchases).toHaveLength(2);
});
it("posts a sale and preserves the price snapshot", () => {
  const { s, line } = setup();
  const receipt = sell(s, [line], "Walk-in");
  s.products[0].price = 2000;
  expect(total(receipt.lines)).toBe(2100);
  expect(s.batches[0].qty).toBe(3);
});
it("rejects expired stock, fractional quantities and overselling atomically", () => {
  const { s, line } = setup();
  for (const qty of [0, -1, 1.2, 4])
    expect(() => sell(s, [line, { ...line, qty }], "Walk-in")).toThrow();
  s.batches[0].expiry = day(-1);
  expect(() => sell(s, [line], "Walk-in")).toThrow();
  expect(s.batches[0].qty).toBe(5);
  expect(s.sales).toHaveLength(0);
});
it("persists offline, isolates demo records and rejects stale writes", async () => {
  const live = await persist("Live");
  expect(live.sales).toHaveLength(0);
  const { s, line } = setup();
  sell(s, [line], "Walk-in");
  await persist("Live", s);
  expect((await persist("Live")).sales).toEqual(s.sales);
  await expect(persist("Live", live)).rejects.toThrow(/another tab/);
  expect((await persist("Demo")).sales.length).toBeGreaterThan(1);
});
it("reconciles demo receipts and sales with stock", () => {
  const s = demo();
  for (const b of s.batches) {
    const units = (orders: typeof s.sales) =>
      orders
        .flatMap((o) => o.lines)
        .reduce((a, l) => a + (l.batch === b.batch ? l.qty : 0), 0);
    expect(units(s.purchases) - units(s.sales)).toBe(b.qty);
  }
});
