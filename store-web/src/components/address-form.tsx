import { FormEvent } from 'react';
import { Address, AddressInput } from '../features/account-api';
import { fetchZipCode } from '../features/zip-code';
import { Field } from './field';

interface AddressFormProps {
  address: Address | null;
  pending: boolean;
  onSave: (input: AddressInput) => void;
  onCancel: () => void;
}

export const AddressForm = ({ address, pending, onSave, onCancel }: AddressFormProps) => {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name));
    onSave({
      id: address?.id ?? null,
      label: text('label'),
      zipCode: text('zipCode'),
      street: text('street'),
      number: text('number'),
      complement: text('complement'),
      district: text('district'),
      city: text('city'),
      state: text('state'),
      isDefault: data.has('isDefault'),
    });
  };

  const fill = async (input: HTMLInputElement) => {
    const found = await fetchZipCode(input.value).catch(() => null);
    const form = input.form;
    if (!found || !form) return;
    for (const [name, value] of Object.entries(found)) {
      const field = form.elements.namedItem(name) as HTMLInputElement;
      if (value) field.value = value;
    }
    (form.elements.namedItem('number') as HTMLInputElement).focus();
  };

  return (
    <form className="panel" onSubmit={submit}>
      <h2>{address ? 'Editar endereço' : 'Novo endereço'}</h2>
      <Field label="Nome do endereço" name="label" placeholder="Casa, trabalho…" defaultValue={address?.label} required maxLength={30} />
      <Field label="CEP" name="zipCode" inputMode="numeric" autoComplete="postal-code" defaultValue={address?.zipCode} required pattern="\d{5}-?\d{3}" maxLength={9} onChange={(event) => void fill(event.target)} />
      <Field label="Rua" name="street" autoComplete="address-line1" defaultValue={address?.street} required />
      <Field label="Número" name="number" defaultValue={address?.number} required maxLength={10} />
      <Field label="Complemento (opcional)" name="complement" autoComplete="address-line2" defaultValue={address?.complement} maxLength={60} />
      <Field label="Bairro" name="district" defaultValue={address?.district} required />
      <Field label="Cidade" name="city" autoComplete="address-level2" defaultValue={address?.city} required />
      <Field label="UF" name="state" autoComplete="address-level1" defaultValue={address?.state} required pattern="[A-Za-z]{2}" maxLength={2} />
      <label className="check">
        <input type="checkbox" name="isDefault" defaultChecked={address?.isDefault} />
        Usar como endereço principal
      </label>
      <button type="submit" className="button" disabled={pending}>
        Salvar endereço
      </button>
      <button type="button" className="link" onClick={onCancel}>
        Cancelar
      </button>
    </form>
  );
};
