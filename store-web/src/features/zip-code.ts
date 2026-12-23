export const fetchZipCode = async (value: string) => {
  const digits = value.replace(/\D/g, '');
  if (digits.length !== 8) return null;
  const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
  const found = (await response.json()) as {
    erro?: string | boolean;
    logradouro: string;
    bairro: string;
    localidade: string;
    uf: string;
  };
  if (found.erro) return null;
  return { street: found.logradouro, district: found.bairro, city: found.localidade, state: found.uf };
};
