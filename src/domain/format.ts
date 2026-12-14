function groupThousands(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function oneDecimal(n: number): string {
  return (Math.round(n * 10) / 10).toString().replace('.', ',');
}

export function formatCount(n: number): string {
  if (n >= 1_000_000) return `${oneDecimal(n / 1_000_000)} M`;
  return groupThousands(n);
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  if (meters < 100_000) return `${oneDecimal(meters / 1000)} km`;
  return `${groupThousands(meters / 1000)} km`;
}
