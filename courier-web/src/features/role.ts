export const isCourier = (token: string): boolean => {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return (JSON.parse(atob(payload)) as { role: string }).role === 'courier';
};
