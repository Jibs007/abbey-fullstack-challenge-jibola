import { useLogout, useMe } from '../auth';
import { Button } from '../components/ui/button';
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
      <Button
        variant="outline"
        size="lg"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        Log out
      </Button>
      {logout.isError && <p role="alert" className="text-danger">{logout.error.message}</p>}
    </main>
  );
}
