// File: src/utils/formatter.js

export const formatIDR = (val) => {
  if (val === null || val === undefined || val === '') return '';
  let str = val.toString();
  if (str.includes('.')) str = str.split('.')[0];
  if (str.includes(',')) str = str.split(',')[0];
  const isNegative = str.startsWith('-');
  const raw = str.replace(/[^0-9]/g, '');
  const formatted = raw.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return isNegative ? `-${formatted}` : formatted;
};

export const parseRaw = (val) => {
  if (val === null || val === undefined || val === '') return 0;
  const str = val.toString();
  const isNegative = str.startsWith('-');
  const raw = str.replace(/[^0-9]/g, '');
  return isNegative ? -Math.abs(Number(raw)) : Number(raw);
};