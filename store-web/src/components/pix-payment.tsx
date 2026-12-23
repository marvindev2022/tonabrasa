import { useState } from 'react';

export const PixPayment = ({ code }: { code: string }) => {
  const [copied, setCopied] = useState(false);

  const copy = () =>
    navigator.clipboard?.writeText(code).then(
      () => setCopied(true),
      () => setCopied(false),
    );

  return (
    <div className="pix">
      <p>Pague com Pix: copie o código e cole no app do seu banco. A loja confirma o pagamento.</p>
      <textarea readOnly rows={3} value={code} aria-label="Pix copia e cola" onFocus={(event) => event.target.select()} />
      <button type="button" className="button secondary" onClick={copy}>
        {copied ? 'Código copiado' : 'Copiar código Pix'}
      </button>
    </div>
  );
};
