import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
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

export type Transaction = {
  id: string;
  source: 'MONO' | 'PRACTICE';
  type: 'CREDIT' | 'DEBIT';
  amountKobo: number;
  narration: string;
  category: string;
  date: string;
  canApplyToSimilar: boolean;
  bankLink: { id: string; institutionName: string | null } | null;
};

type TransactionPage = { items: Transaction[]; total: number; nextCursor: string | null };

export function useTransactions(params: Record<string, string>) {
  const query = new URLSearchParams(params).toString();
  return useInfiniteQuery({
    queryKey: ['transactions', query],
    queryFn: ({ pageParam }) => api<TransactionPage>('GET', `/transactions?${query}${pageParam && `&cursor=${pageParam}`}`),
    initialPageParam: '',
    getNextPageParam: (last) => last.nextCursor,
    placeholderData: keepPreviousData,
  });
}

export type Partner = {
  partnershipId: string;
  user: { id: string; name: string | null; email: string };
  myShare: 'PERCENTAGES' | 'TOTALS';
  invitedAt: string;
  since: string | null;
};

type PartnerView = {
  savedPercent: number | null;
  totals: { receivedKobo: number; spentKobo: number; netKobo: number } | null;
  byCategory: { category: string; percent: number }[];
};
export type Comparison = { me: PartnerView; partner: PartnerView };

export const usePartners = () =>
  useQuery({
    queryKey: ['partners'],
    queryFn: () =>
      api<{ accepted: Partner[]; incoming: Partner[]; outgoing: { partnershipId: string; user: { email: string } }[] }>('GET', '/partners'),
  });

export const useCompare = (userId: string, period: 'month' | 'year') =>
  useQuery({
    queryKey: ['partners', userId, period],
    queryFn: () => api<Comparison>('GET', `/partners/${userId}/compare?period=${period}`),
    placeholderData: keepPreviousData,
  });
