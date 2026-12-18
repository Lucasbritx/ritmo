export type Habit = {
  name: string;
  icon: string;
  days: number[];
  fire: boolean;
  start: string;
  log: string[];
};
export type Task = { name: string; date: string; done?: boolean };
export type Data = { h: Habit[]; t: Task[] };
export const date = (s: string) => new Date(s + "T12:00:00");
export const key = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export function shift(s: string, n: number) {
  const d = date(s);
  d.setDate(d.getDate() + n);
  return key(d);
}
export const due = (h: Habit, s: string) => h.days.includes(date(s).getDay());
export const count = (h: Habit, p: string) =>
  h.log.filter((d) => d.startsWith(p)).length;
export function streak(h: Habit, today: string) {
  const log = new Set(h.log);
  let n = 0;
  for (let d = today; d >= h.start; d = shift(d, -1)) {
    if (!due(h, d)) continue;
    if (log.has(d)) n++;
    else if (d !== today) break;
  }
  return n;
}
export function mark(h: Habit, d: string, today: string) {
  if (d > today || !due(h, d)) return h;
  return {
    ...h,
    start: d < h.start ? d : h.start,
    log: h.log.includes(d) ? h.log.filter((x) => x !== d) : [...h.log, d],
  };
}
export const icons = [
  "📚",
  "🏃",
  "💧",
  "🧘",
  "💻",
  "🎯",
  "🌱",
  "🎸",
  "🚲",
  "📝",
  "💪",
  "🌙",
];
export const blank = (): Habit => ({
  name: "",
  icon: icons[0],
  days: [0, 1, 2, 3, 4, 5, 6],
  fire: true,
  start: key(),
  log: [],
});
export const initial = (): Data => ({
  h: [
    "Ler 10 páginas",
    "Fazer atividade física",
    "Beber 2 L de água",
    "Meditar 5 minutos",
  ].map((name, i) => ({ ...blank(), name, icon: icons[i] })),
  t: [],
});
const valid = (d: string) => /^\d{4}-\d\d-\d\d$/.test(d) && key(date(d)) === d;
export function parse(raw: string): Data {
  const data: Data = JSON.parse(raw);
  if (
    !Array.isArray(data.h) ||
    !Array.isArray(data.t) ||
    ![...data.h, ...data.t].every(
      (a) => typeof a.name === "string" && a.name.trim(),
    ) ||
    !data.h.every(
      (h) =>
        valid(h.start) &&
        typeof h.icon === "string" &&
        typeof h.fire === "boolean" &&
        Array.isArray(h.days) &&
        h.days.length &&
        h.days.every((d) => Number.isInteger(d) && d >= 0 && d < 7) &&
        Array.isArray(h.log) &&
        h.log.every(valid) &&
        new Set(h.log).size === h.log.length,
    ) ||
    !data.t.every(
      (t) =>
        valid(t.date) && (t.done === undefined || typeof t.done === "boolean"),
    )
  )
    throw Error("Backup inválido");
  return data;
}
