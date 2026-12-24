import { Skeleton } from '../skeleton';
import { useEffect, useState } from 'react';
import { AddressForm } from '../address-form';
import { Address, AddressInput, deleteAddress, fetchAddresses, saveAddress } from '../../features/account-api';
import { useAction } from '../../features/use-action';
import { confirmDialog } from '../../features/dialogs';

export const AddressesSection = () => {
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [editing, setEditing] = useState<Address | 'new' | null>(null);
  const { pending, run } = useAction();

  useEffect(() => {
    fetchAddresses().then(setAddresses, () => undefined);
  }, []);

  const save = async (input: AddressInput) => {
    const saved = await run(async () => setAddresses(await saveAddress(input)), 'Endereço salvo.');
    if (saved) setEditing(null);
  };

  const remove = async (address: Address) => {
    if (!(await confirmDialog(`Excluir o endereço ${address.label}?`, 'Excluir'))) return;
    void run(async () => setAddresses(await deleteAddress(address.id)), 'Endereço excluído.');
  };

  return (
    <>
      {editing ? (
        <AddressForm
          address={editing === 'new' ? null : editing}
          pending={pending}
          onSave={save}
          onCancel={() => setEditing(null)}
        >
        </AddressForm>
      ) : (
        <section className="panel">
          <h2>Endereços</h2>
          {!addresses && <Skeleton />}
          {addresses?.length === 0 && <p className="muted">Nenhum endereço cadastrado.</p>}
          {addresses?.map((address) => (
            <article className="address" key={address.id}>
              <h3>
                {address.label}
                {address.isDefault && <span className="badge">Principal</span>}
              </h3>
              <p className="muted">
                {address.street}, {address.number} {address.complement}
                <br />
                {address.district} · {address.city}/{address.state} · {address.zipCode}
              </p>
              <div className="line-row">
                <button type="button" className="link" onClick={() => remove(address)}>
                  Excluir
                </button>
                <button type="button" className="link" onClick={() => setEditing(address)}>
                  Editar
                </button>
              </div>
            </article>
          ))}
          <button type="button" className="button" onClick={() => setEditing('new')}>
            Adicionar endereço
          </button>
        </section>
      )}
    </>
  );
};
