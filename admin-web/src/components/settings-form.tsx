import { FormEvent } from 'react';
import { Field } from '../../../store-web/src/components/field';
import { toCents } from '../features/price';
import { StoreSettings } from '../features/store-api';

const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const amount = (cents: number) => (cents / 100).toFixed(2).replace('.', ',');

interface SettingsFormProps {
  settings: StoreSettings;
  pending: boolean;
  onSave: (settings: StoreSettings) => void;
}

export const SettingsForm = ({ settings, pending, onSave }: SettingsFormProps) => {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? '');
    const hours = days.map((_, index) => {
      const open = text(`open${index}`);
      const close = text(`close${index}`);
      return open && close ? { open, close } : null;
    });
    onSave({
      paused: data.has('paused'),
      hours: hours.some(Boolean) ? hours : null,
      phone: text('phone'),
      address: text('address'),
      legalName: text('legalName'),
      document: text('document'),
      pixKey: text('pixKey'),
      pixName: text('pixName'),
      pixCity: text('pixCity'),
      location: text('location'),
      deliveryBaseCents: toCents(text('deliveryBase') || '0'),
      deliveryPerKmCents: toCents(text('deliveryPerKm') || '0'),
      courierPercent: Number(text('courierPercent')),
      fuelPriceCents: toCents(text('fuelPrice') || '0'),
      kmPerLiter: Number(text('kmPerLiter')),
      deliveryMinutes: Number(text('deliveryMinutes')),
    });
  };

  return (
    <form className="panel" onSubmit={submit}>
      <h2>Funcionamento</h2>
      <label className="check">
        <input type="checkbox" name="paused" defaultChecked={settings.paused} />
        Fechar a loja agora (não aceita pedidos pelo site)
      </label>
      <p className="muted">Dia em branco fica fechado. Tudo em branco aceita pedidos a qualquer hora.</p>
      {days.map((day, index) => (
        <div className="hours" key={day}>
          <span>{day}</span>
          <input type="time" name={`open${index}`} aria-label={`${day}: abre`} defaultValue={settings.hours?.[index]?.open} />
          <input type="time" name={`close${index}`} aria-label={`${day}: fecha`} defaultValue={settings.hours?.[index]?.close} />
        </div>
      ))}
      <h2>Entrega por distância</h2>
      <p className="muted">
        A taxa é o mínimo mais o valor por km até o cliente. Sem valor por km, vale a taxa do bairro. No Google Maps,
        clique com o botão direito na loja para copiar o local.
      </p>
      <Field label="Local da loja (latitude, longitude)" name="location" defaultValue={settings.location} pattern="-?\d{1,2}(\.\d+)?\s*,\s*-?\d{1,3}(\.\d+)?" />
      <Field label="Taxa mínima (R$)" name="deliveryBase" inputMode="decimal" pattern="\d{1,4}([.,]\d{1,2})?" defaultValue={amount(settings.deliveryBaseCents)} />
      <Field label="Valor por km (R$)" name="deliveryPerKm" inputMode="decimal" pattern="\d{1,4}([.,]\d{1,2})?" defaultValue={amount(settings.deliveryPerKmCents)} />
      <h2>Entregador</h2>
      <Field label="Prazo de entrega (minutos)" name="deliveryMinutes" type="number" min={10} max={240} required defaultValue={settings.deliveryMinutes} />
      <Field label="Parte da taxa que fica com o entregador (%)" name="courierPercent" type="number" min={0} max={100} required defaultValue={settings.courierPercent} />
      <Field label="Preço do litro de combustível (R$)" name="fuelPrice" inputMode="decimal" pattern="\d{1,2}([.,]\d{1,2})?" defaultValue={amount(settings.fuelPriceCents)} />
      <Field label="Consumo da moto (km por litro)" name="kmPerLiter" type="number" min={1} max={200} required defaultValue={settings.kmPerLiter} />
      <h2>Pix</h2>
      <Field label="Chave Pix (telefone com +55)" name="pixKey" defaultValue={settings.pixKey} maxLength={77} />
      <Field label="Nome do recebedor" name="pixName" defaultValue={settings.pixName} maxLength={25} />
      <Field label="Cidade do recebedor" name="pixCity" defaultValue={settings.pixCity} maxLength={15} />
      <h2>Dados da loja</h2>
      <Field label="Telefone" name="phone" defaultValue={settings.phone} maxLength={20} />
      <Field label="Endereço" name="address" defaultValue={settings.address} maxLength={160} />
      <Field label="Razão social ou nome do responsável" name="legalName" defaultValue={settings.legalName} maxLength={120} />
      <Field label="CNPJ ou CPF" name="document" defaultValue={settings.document} maxLength={20} />
      <button type="submit" className="button" disabled={pending}>
        Salvar
      </button>
    </form>
  );
};
