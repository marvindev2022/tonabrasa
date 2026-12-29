import { Injectable } from '@nestjs/common';

export interface ZipAddress {
  street: string;
  district: string;
  city: string;
  state: string;
}

@Injectable()
export class ZipCodes {
  async find(zipCode: string): Promise<ZipAddress | null> {
    const response = await fetch(`https://viacep.com.br/ws/${zipCode}/json/`, { signal: AbortSignal.timeout(5_000) });
    const found = (await response.json()) as {
      erro?: string | boolean;
      logradouro: string;
      bairro: string;
      localidade: string;
      uf: string;
    };
    if (found.erro) return null;
    return { street: found.logradouro, district: found.bairro, city: found.localidade, state: found.uf };
  }
}
