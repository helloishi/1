// Tiny console helpers shared by the build steps.

export function log(message) {
  console.log(message);
}

export function heading(title) {
  console.log(`\n== ${title}`);
}

export function formatBytes(bytes) {
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(2)} MB`;
  if (bytes >= 1e3) return `${(bytes / 1e3).toFixed(1)} KB`;
  return `${bytes} B`;
}
