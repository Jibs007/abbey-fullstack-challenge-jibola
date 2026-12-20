import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate, Outlet } from 'react-router';
import { api, ApiError } from './api';
import { Button } from './components/ui/button';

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

export const ME = ['me'];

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

const startOf = { PROFILE: '/onboarding/profile', LINK_BANK: '/onboarding/bank', DONE: '/' };

// Who may open each group of pages. Linking a bank stays open later, to add more banks.
const RULES = {
  guest: (user: User | null) => !user,
  profile: (user: User | null) => !!user && user.onboardingStep !== 'DONE',
  bank: (user: User | null) => !!user && user.onboardingStep !== 'PROFILE',
  app: (user: User | null) => user?.onboardingStep === 'DONE',
};

/** Shows its pages to the right people and sends everyone else to where they should be. */
export function Gate({ allow }: { allow: keyof typeof RULES }) {
  const me = useMe();
  if (me.isPending) return <p className="p-10 text-soft" role="status">Loading…</p>;
  if (me.isError) {
    return (
      <div className="flex flex-col items-start gap-4 p-10" role="alert">
        <p>{me.error.message}</p>
        <Button variant="outline" onClick={() => me.refetch()}>Try again</Button>
      </div>
    );
  }
  if (!RULES[allow](me.data)) return <Navigate to={me.data ? startOf[me.data.onboardingStep] : '/login'} replace />;
  return <Outlet />;
}
