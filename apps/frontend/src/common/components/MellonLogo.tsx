type MellonLogoProps = {
  size?: number;
  theme?: 'dark' | 'light';
  className?: string;
};

export function MellonLogo({ size = 26, theme = 'dark', className = '' }: MellonLogoProps) {
  const src = theme === 'light' ? '/logo/m-dark.png' : '/logo/m-white.png';

  return (
    <img
      src={src}
      alt="Mellon"
      width={size}
      height={size}
      className={`block object-contain ${className}`}
      draggable={false}
    />
  );
}
