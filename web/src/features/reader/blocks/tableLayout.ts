export function shouldStackTable(headers: readonly string[]): boolean {
  return (
    headers.length > 3 ||
    headers.some((header) => header.includes("例句") || header.length >= 6)
  );
}
