import type { Countdown } from '../core';

export function describeCount({ status, days }: Pick<Countdown, 'status' | 'days'>): string {
  if (status === 'today') return '就是今天';
  return status === 'past' ? `已過 ${days} 天` : `還有 ${days} 天`;
}
