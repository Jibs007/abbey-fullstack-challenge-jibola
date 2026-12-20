import { useLogout, useMe } from '../auth';
import { MirrorLogo } from '../components/MirrorLogo';

// Stands in until the Overview screen is built.
export function HomePage() {
  const { data: user } = useMe();
  const logout = useLogout();
  return (
    <main className="flex min-h-dvh flex-col items-start gap-6 p-10">
      <MirrorLogo />
      <h1 className="text-3xl">You're in{user?.firstName && `, ${user.firstName}`}</h1>
      <p className="text-soft">Logged in as {user?.email}. Your overview will appear here.</p>
      <button
        className="rounded-xl border border-edge px-5 py-3 font-medium hover:border-mute"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        Log out
      </button>
      {logout.isError && <p role="alert" className="text-danger">{logout.error.message}</p>}
    </main>
  );
}
