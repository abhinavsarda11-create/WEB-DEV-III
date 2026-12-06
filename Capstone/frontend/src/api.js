const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function api(path, { method = 'GET', body, raw } = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: body && JSON.stringify(body),
  });
  if (raw) return res;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

export const CATEGORIES = {
  expense: ['Food', 'Rent', 'Transport', 'Shopping', 'Bills', 'Education', 'Health', 'Entertainment', 'Other'],
  income: ['Salary', 'Pocket money', 'Freelance', 'Gift', 'Other'],
};
export const money = (n) => '\u20B9' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const thisMonth = () => new Date().toISOString().slice(0, 7);
