// Static links also work without JavaScript. Add browser-only state when available.
export function syncLocaleLink() {
  const link = document.querySelector<HTMLAnchorElement>('.locale-switch');
  if (!link) return;
  link.search = location.search;
  link.hash = location.hash;
}
