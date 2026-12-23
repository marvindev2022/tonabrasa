export const canDeliver = (token: string): boolean => {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const { role } = JSON.parse(atob(payload)) as { role: string };
  return role === 'courier' || role === 'store_admin';
};
