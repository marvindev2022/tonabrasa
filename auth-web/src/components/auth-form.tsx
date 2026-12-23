import { FormEvent, ReactNode } from 'react';

interface AuthFormProps {
  title: string;
  subtitle: string;
  action: string;
  error: string | null;
  pending: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  footer: ReactNode;
  children: ReactNode;
}

export const AuthForm = (props: AuthFormProps) => (
  <form className="form" onSubmit={props.onSubmit}>
    <h1>{props.title}</h1>
    <p className="muted">{props.subtitle}</p>
    {props.children}
    {props.error && (
      <p className="error" role="alert">
        {props.error}
      </p>
    )}
    <button type="submit" disabled={props.pending}>
      {props.action}
    </button>
    <p className="muted centered">{props.footer}</p>
  </form>
);
