// Datas sempre no fuso do aparelho. Um dia é uma chave 'AAAA-MM-DD'.
const two = (n) => String(n).padStart(2, '0');

export const dayKey = (t = Date.now()) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};

// Meio-dia evita qualquer tropeço de horário de verão ao somar dias.
export const fromKey = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};

export const addDays = (k, n) => {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};

export const diffDays = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 864e5);

export const nextMidnight = (t) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
};

// Semana de domingo a sábado, igual ao calendário da parede.
export const weekStart = (k) => addDays(k, -fromKey(k).getDay());
export const weekDays = (k) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(k), i));

export const monthOf = (k) => k.slice(0, 7);
export const monthLength = (m) => {
  const [y, mm] = m.split('-').map(Number);
  return new Date(y, mm, 0).getDate();
};
export const monthDays = (m) => Array.from({ length: monthLength(m) }, (_, i) => `${m}-${two(i + 1)}`);
export const shiftMonth = (m, n) => {
  const [y, mm] = m.split('-').map(Number);
  return dayKey(new Date(y, mm - 1 + n, 1, 12)).slice(0, 7);
};

export const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const WEEK_LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
export const WEEK_NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export const monthName = (m) => MONTHS[Number(m.slice(5, 7)) - 1];
export const longDay = (k) => {
  const d = fromKey(k);
  return `${WEEK_NAMES[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
};
export const shortDay = (k) => {
  const d = fromKey(k);
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
};

// 95 -> '1h35', 45 -> '45 min', 120 -> '2h'
export const minutesLabel = (min) => {
  const m = Math.floor(min);
  if (m < 60) return `${m} min`;
  const r = m % 60;
  return `${Math.floor(m / 60)}h${r ? two(r) : ''}`;
};

// 'Falta 1h30', 'Faltam 45 min', 'Faltam 2h'
export const missing = (min, past = false) => `${min === 1 || (min >= 60 && min < 120) ? (past ? 'Faltou' : 'Falta') : past ? 'Faltaram' : 'Faltam'} ${minutesLabel(min)}`;

// Relógio do cronômetro: 2700 -> '45:00', 5400 -> '1:30:00'
export const clock = (sec) => {
  const s = Math.max(0, Math.ceil(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${two(m)}:${two(s % 60)}`;
};
