import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate, Outlet } from 'react-router';
import { api, ApiError } from './api';

export type User = {
  id: string;
  email: string;
  name: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  dateOfBirth: string | null;
  stateOfResidence: string | null;
  onboardingStep: 'PROFILE' | 'LINK_BANK' | 'DONE';
};

const ME = ['me'];

/** The logged-in user, or null when nobody is logged in. */
export const useMe = () =>
  useQuery({
    queryKey: ME,
    queryFn: () =>
      api<{ user: User }>('GET', '/me').then(
        (res) => res.user,
        (err) => {
          if (err instanceof ApiError && err.status === 401) return null;
          throw err;
        },
      ),
  });

export function useLogin(path: '/auth/login' | '/auth/register' | '/auth/demo') {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body?: { email: string; password: string }) => api<{ user: User }>('POST', path, body),
    onSuccess: ({ user }) => queryClient.setQueryData(ME, user),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>('POST', '/auth/logout'),
    onSuccess: () => {
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== ME[0] }); // the next user must not see this data
      queryClient.setQueryData(ME, null);
    },
  });
}

/** Shows its pages only to logged-in users ("user") or only to visitors ("guest"). */
export function Gate({ allow }: { allow: 'user' | 'guest' }) {
  const me = useMe();
  if (me.isPending) return <p className="p-10 text-soft" role="status">Loading…</p>;
  if (me.isError) {
    return (
      <div className="flex flex-col items-start gap-4 p-10" role="alert">
        <p>{me.error.message}</p>
        <button className="rounded-xl border border-edge px-4 py-2" onClick={() => me.refetch()}>Try again</button>
      </div>
    );
  }
  if (allow === 'user' && !me.data) return <Navigate to="/login" replace />;
  if (allow === 'guest' && me.data) return <Navigate to="/" replace />;
  return <Outlet />;
}
