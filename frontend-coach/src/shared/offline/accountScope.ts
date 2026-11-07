export function accountId(): string {
  try { return (JSON.parse(localStorage.getItem('density.auth.user') ?? 'null') as { id?: string } | null)?.id ?? 'unassigned'; }
  catch { return 'unassigned'; }
}
export function accountKey(key: string, owner = accountId()) { return `${key}.account.${encodeURIComponent(owner)}`; }
export const accountStorage = {
  getItem(key: string) { return localStorage.getItem(accountKey(key)); },
  setItem(key: string, value: string) { localStorage.setItem(accountKey(key), value); },
  removeItem(key: string) { localStorage.removeItem(accountKey(key)); },
};
