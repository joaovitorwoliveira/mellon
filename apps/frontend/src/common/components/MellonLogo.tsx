type MellonLogoProps = {
  size?: number;
  zoom?: number;
  theme?: 'dark' | 'light';
  className?: string;
};

const MELLON_LOGO_ZOOM = 1.34;

export function MellonLogo({
  size = 26,
  zoom = MELLON_LOGO_ZOOM,
  theme = 'dark',
  className = '',
}: MellonLogoProps) {
  const src = theme === 'light' ? '/logo/m-dark.png' : '/logo/m-white.png';

  return (
    <img
      src={src}
      alt="Mellon"
      width={size}
      height={size}
      style={{ transform: `scale(${zoom})` }}
      className={`block shrink-0 ${className}`}
      draggable={false}
    />
  );
}
