import { FormEvent } from 'react';
import { Field } from '../../../store-web/src/components/field';
import { StoreSettings } from '../features/store-api';

const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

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
