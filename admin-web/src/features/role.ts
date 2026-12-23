export type Role = 'store_admin' | 'store_staff';

export const roleOf = (token: string): Role | null => {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const { role } = JSON.parse(atob(payload)) as { role: string };
  return role === 'store_admin' || role === 'store_staff' ? role : null;
};
