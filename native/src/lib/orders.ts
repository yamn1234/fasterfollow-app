import * as api from './api';

export const orderNo = (o: any) => o?.reference_id ?? o?.reference ?? o?.id;
export const orderStatus = (o: any) => (typeof o?.status === 'string' ? o.status : o?.status?.name ?? o?.status?.customized?.name ?? '');
export const orderTotal = (o: any) => api.amount(o?.total ?? o?.amounts?.total ?? o?.total_amount);
export const orderDate = (o: any) => {
  const d = o?.date?.date ?? o?.created_at ?? o?.date;
  if (!d) return '';
  const x = new Date(String(d).replace(' ', 'T'));
  return isNaN(x.getTime()) ? String(d) : x.toLocaleDateString('ar-SA-u-nu-latn', { year: 'numeric', month: 'short', day: 'numeric' });
};

