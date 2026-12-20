import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from './api';

export type Account = {
  id: string;
  institutionName: string | null;
  accountName: string | null;
  last4: string | null;
  type: string | null;
  balanceKobo: number | null;
  lastSyncedAt: string | null;
  source: 'MONO' | 'PRACTICE';
};

export type Summary = {
  totals: { receivedKobo: number; spentKobo: number; netKobo: number; txCount: number };
  series: { bucket: string; receivedKobo: number; spentKobo: number }[];
  byCategory: { category: string; spentKobo: number; txCount: number; share: number }[];
};

export type Period = 'today' | 'week' | 'month' | 'year';
export type Cards = Record<Period, { spentKobo: number; receivedKobo: number; txCount: number }>;

export const useConfig = () =>
  useQuery({
    queryKey: ['config'],
    queryFn: () => api<{ demoMode: boolean; monoPublicKey: string | null }>('GET', '/config'),
    staleTime: Infinity,
  });

export const useAccounts = () =>
  useQuery({
    queryKey: ['accounts'],
    queryFn: () => api<{ accounts: Account[]; totalBalanceKobo: number }>('GET', '/accounts'),
  });

export const useCards = (account: string) =>
  useQuery({
    queryKey: ['cards', account],
    queryFn: () => api<Cards>('GET', `/summary/cards?${new URLSearchParams({ account })}`),
    placeholderData: keepPreviousData,
  });

export function useSummary(params: Record<string, string>) {
  const query = new URLSearchParams(params).toString();
  return useQuery({
    queryKey: ['summary', query],
    queryFn: () => api<Summary>('GET', `/summary?${query}`),
    placeholderData: keepPreviousData,
  });
}
