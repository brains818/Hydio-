// format.js — display helpers shared by every view.

const usd0 = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
});
const usd2 = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2,
});
const plain = new Intl.NumberFormat('en-US');

export const money = (n) => usd0.format(Math.round(n || 0));
export const moneyCents = (n) => usd2.format(n || 0);
export const num = (n) => plain.format(Math.round(n || 0));
export const pct = (n, digits = 1) => `${(n * 100).toFixed(digits)}%`;

/** Money factors are conventionally quoted to five decimal places. */
export const mf = (n) => n.toFixed(5);

export function longDate(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  });
}

export function shortDate(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** Escape untrusted text before it goes into an innerHTML template. */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function mileageLabel(miles) {
  return `${miles / 1000}k mi/yr`;
}

export function plural(count, one, many = `${one}s`) {
  return `${num(count)} ${count === 1 ? one : many}`;
}
