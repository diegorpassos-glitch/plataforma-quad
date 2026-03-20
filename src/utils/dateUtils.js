import { addDays, format, getISOWeek, getYear } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const DIAS       = ['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo'];
export const DIAS_SHORT = ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
export const TURNOS     = ['manhã','tarde','noite','aulão','fórum'];

export const TURNO_CONFIG = {
  'manhã': {
    label: 'Manhã',
    slots: [
      { idx: 0, label: 'Aula 1', hora: '08h00', duracao: 1.5 },
      { idx: 1, label: 'Aula 2', hora: '09h30', duracao: 1.5 },
    ],
    duracaoTotal: 3,
    diasValidos: [0,1,2,3,4,5,6],
  },
  'tarde': {
    label: 'Tarde',
    slots: [
      { idx: 0, label: 'Aula 1', hora: '14h00', duracao: 2 },
      { idx: 1, label: 'Aula 2', hora: '16h00', duracao: 2 },
    ],
    duracaoTotal: 4,
    diasValidos: [0,1,2,3,4,5,6],
  },
  'noite': {
    label: 'Noite',
    slots: [
      { idx: 0, label: 'Aula 1', hora: '19h00', duracao: 1.5 },
      { idx: 1, label: 'Aula 2', hora: '20h30', duracao: 1.5 },
    ],
    duracaoTotal: 3,
    diasValidos: [0,1,2,3,4,5,6],
  },
  'aulão': {
    label: 'Aulão',
    slots: [
      { idx: 0, label: 'Aulão', hora: '22h00', duracao: 2 },
    ],
    duracaoTotal: 2,
    diasValidos: [0,1,2,3,4,5,6],
  },
  'fórum': {
    label: 'Fórum',
    slots: [
      { idx: 0, label: 'Fórum', hora: '12h00', duracao: 1 },
    ],
    duracaoTotal: 1,
    diasValidos: [1, 3], // terça e quinta
  },
};

// Duração de um encontro em horas por turno+slot
export function duracaoEncontro(turno, slot = 0) {
  return TURNO_CONFIG[turno]?.slots[slot]?.duracao ?? 1.5;
}

// Carga horária entre duas datas para um turno
// Conta todos os dias (seg-dom) × slots do turno
export function calcularCargaHoraria(dataInicio, dataFim, turno) {
  if (!dataInicio || !dataFim) return 0;
  const ini  = new Date(dataInicio + 'T00:00:00');
  const fim  = new Date(dataFim   + 'T00:00:00');
  if (fim < ini) return 0;
  const cfg  = TURNO_CONFIG[turno];
  if (!cfg) return 0;
  let total  = 0;
  const cur  = new Date(ini);
  while (cur <= fim) {
    const dow = (cur.getDay() + 6) % 7; // 0=seg
    if (cfg.diasValidos.includes(dow)) {
      cfg.slots.forEach(s => { total += s.duracao; });
    }
    cur.setDate(cur.getDate() + 1);
  }
  return Math.round(total * 10) / 10;
}

// Número máximo de encontros (slots) entre duas datas para um turno
export function calcularMaxEncontros(dataInicio, dataFim, turno) {
  if (!dataInicio || !dataFim) return 0;
  const ini = new Date(dataInicio + 'T00:00:00');
  const fim = new Date(dataFim   + 'T00:00:00');
  if (fim < ini) return 0;
  const cfg = TURNO_CONFIG[turno];
  if (!cfg) return 0;
  let total = 0;
  const cur = new Date(ini);
  while (cur <= fim) {
    const dow = (cur.getDay() + 6) % 7;
    if (cfg.diasValidos.includes(dow)) total += cfg.slots.length;
    cur.setDate(cur.getDate() + 1);
  }
  return total;
}

export function getSemanaKey(date = new Date()) {
  const y = getYear(date);
  const w = String(getISOWeek(date)).padStart(2,'0');
  return `${y}-W${w}`;
}

export function parseSemanaKey(key) {
  const [y, w] = key.split('-W');
  return { year: parseInt(y), week: parseInt(w) };
}

export function semanaLabel(key) {
  const monday = getMondayOfWeek(key);
  const sunday = addDays(monday, 6);
  const { week } = parseSemanaKey(key);
  return `Semana ${week} — ${format(monday,'dd/MM')} a ${format(sunday,'dd/MM/yyyy')}`;
}

export function getMondayOfWeek(key) {
  const { year, week } = parseSemanaKey(key);
  const jan4    = new Date(year, 0, 4);
  const dayOfW  = jan4.getDay() || 7;
  const monday  = new Date(jan4);
  monday.setDate(jan4.getDate() - dayOfW + 1 + (week - 1) * 7);
  return monday;
}

export function getDiasOfWeek(key) {
  const monday = getMondayOfWeek(key);
  return Array.from({length:7}, (_,i) => addDays(monday, i));
}

export function prevSemana(key) {
  return getSemanaKey(addDays(getMondayOfWeek(key), -7));
}

export function nextSemana(key) {
  return getSemanaKey(addDays(getMondayOfWeek(key), 7));
}

export function formatDate(date) {
  return format(date, 'dd/MM', { locale: ptBR });
}

export const STATUS_COLORS = {
  'em andamento': 'blue',
  'concluída':    'green',
  'pausada':      'yellow',
  'cancelada':    'red',
};

export const TURNO_COLORS = {
  manhã:  'yellow',
  tarde:  'blue',
  noite:  'purple',
  aulão:  'accent',
  fórum:  'green',
};
