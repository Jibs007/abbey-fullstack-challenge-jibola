type Props = { size?: number; showWordmark?: boolean; variant?: 'onDark' | 'onLight'; className?: string };

const UP = [[9, 17, 14], [21, 9, 22], [33, 20, 11], [45, 13, 18]] as const;
const DOWN = [[9, 34, 9], [21, 34, 15], [33, 34, 7], [45, 34, 12]] as const;

/** Mirror logo (option A: mirrored bars). Wordmark uses Space Grotesk 600, so load it in index.html. */
export function MirrorLogo({ size = 32, showWordmark = true, variant = 'onDark', className }: Props) {
  const fill = variant === 'onDark' ? '#B6F23D' : '#0B0D0C';
  const text = variant === 'onDark' ? '#F4F5F2' : '#0B0D0C';
  return (
    <span className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.3 }}>
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden={showWordmark} role={showWordmark ? undefined : 'img'} aria-label={showWordmark ? undefined : 'Mirror'}>
        <g fill={fill}>{UP.map(([x, y, h]) => <rect key={x} x={x} y={y} width={8} height={h} rx={2} />)}</g>
        {variant === 'onDark' && <rect x={6} y={31.5} width={52} height={1.5} rx={0.75} fill="#F4F5F2" opacity={0.5} />}
        <g fill={fill} opacity={variant === 'onDark' ? 0.32 : 0.28}>{DOWN.map(([x, y, h]) => <rect key={x} x={x} y={y} width={8} height={h} rx={2} />)}</g>
      </svg>
      {showWordmark && (
        <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: size * 0.8, letterSpacing: '-0.03em', color: text, lineHeight: 1 }}>
          Mirror
        </span>
      )}
    </span>
  );
}
