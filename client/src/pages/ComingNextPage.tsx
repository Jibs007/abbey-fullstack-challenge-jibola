export function ComingNextPage({ title }: { title: string }) {
  return (
    <>
      <title>{`${title} · Mirror`}</title>
      <h1 className="text-[32px]">{title}</h1>
      <p className="text-soft">This screen is being built next.</p>
    </>
  );
}
