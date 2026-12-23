import { Skeleton } from '../skeleton';
import { FormEvent, useEffect, useState } from 'react';
import { Field } from '../field';
import { fetchProfile, Profile, updateProfile } from '../../features/account-api';
import { useAction } from '../../features/use-action';

export const ProfileSection = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const { pending, run } = useAction();

  useEffect(() => {
    fetchProfile().then(setProfile, () => undefined);
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(
      async () =>
        setProfile(await updateProfile({ name: String(form.get('name')), phone: String(form.get('phone')) })),
      'Dados salvos.',
    );
  };

  return (
    <>
      {profile ? (
        <form className="panel" onSubmit={submit}>
          <h2>Meus dados</h2>
          <Field label="Nome" name="name" defaultValue={profile.name} autoComplete="name" required minLength={2} />
          <Field label="Telefone" name="phone" type="tel" defaultValue={profile.phone ?? ''} autoComplete="tel" required />
          <Field label="E-mail" value={profile.email} readOnly />
          <button type="submit" className="button" disabled={pending}>
            Salvar
          </button>
        </form>
      ) : (
        <Skeleton />
      )}
    </>
  );
};
