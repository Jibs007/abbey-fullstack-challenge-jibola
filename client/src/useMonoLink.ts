import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from './api';
import { useMe } from './auth';
import { useConfig } from './data';

type SyncResult = { id: string; dataStatus: string; imported: number };

const RETRY_MS = 3000;
const MAX_RETRIES = 20;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function useMonoLink() {
  const { data: user } = useMe();
  const key = useConfig().data?.monoPublicKey;
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function importBank(code: string) {
    setBusy(true);
    setError('');
    setMessage('Bringing in your balance and transactions…');
    try {
      let result = await api<SyncResult>('POST', '/mono/exchange', { code });
      await queryClient.invalidateQueries();
      for (let i = 0; result.dataStatus === 'PROCESSING' && i < MAX_RETRIES; i++) {
        await wait(RETRY_MS);
        result = await api<SyncResult>('POST', `/mono/${result.id}/sync`);
      }
      await queryClient.invalidateQueries();
      setMessage(
        result.dataStatus === 'PROCESSING'
          ? 'Your bank is linked and still syncing. Sync it again in a minute.'
          : `Bank linked. ${result.imported} new transactions added.`,
      );
    } catch (err) {
      setMessage('');
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  async function open(institution?: { id: string; auth_method: string }) {
    if (!key || !user) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const { default: Connect } = await import('@mono.co/connect.js');
      const connect = new Connect({
        key,
        scope: 'auth',
        data: { customer: { name: user.name, email: user.email } },
        reference: crypto.randomUUID(),
        onSuccess: ({ code }) => {
          connect.close();
          void importBank(code);
        },
        onEvent: (name, data) => {
          if (name === 'ERROR') setError(data?.errorMessage ?? 'Mono could not link that bank');
        },
      });
      connect.setup(institution && { selectedInstitution: institution });
      connect.open();
    } catch {
      setError('Could not open Mono. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return { enabled: !!key, busy, message, error, open };
}
