function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

function generateColorFromHash(hash: number, offset: number): string {
  const hue = (hash + offset * 137) % 360;
  const saturation = 60 + (hash % 20);
  const lightness = 40 + (hash % 20);
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

export function generateGradientFromTitle(title: string): string {
  const hash = hashString(title);

  const color1 = generateColorFromHash(hash, 0);
  const color2 = generateColorFromHash(hash, 1);

  const angle = (hash % 8) * 45;

  return `linear-gradient(${angle}deg, ${color1}, ${color2})`;
}

export function generateGradientSeed(title: string): string {
  return hashString(title).toString();
}

export function generateGradientFromSeed(seed: string): string {
  const hash = parseInt(seed, 10);

  const color1 = generateColorFromHash(hash, 0);
  const color2 = generateColorFromHash(hash, 1);

  const angle = (hash % 8) * 45;

  return `linear-gradient(${angle}deg, ${color1}, ${color2})`;
}
