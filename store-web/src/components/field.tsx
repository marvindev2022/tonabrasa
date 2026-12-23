import { InputHTMLAttributes } from 'react';

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string };

export const Field = ({ label, ...input }: FieldProps) => (
  <label className="field">
    {label}
    <input {...input} />
  </label>
);
