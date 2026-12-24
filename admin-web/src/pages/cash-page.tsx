import { Skeleton } from '../../../store-web/src/components/skeleton';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Field } from '../../../store-web/src/components/field';
import { Ranking } from '../components/ranking';
import { formatMoney } from '../../../store-web/src/features/money';
import { useAction } from '../../../store-web/src/features/use-action';
import { Cash, closeCash, fetchCash, openCash } from '../features/cash-api';
import { paymentLabels } from '../features/orders-api';
import { toCents } from '../features/price';
import { confirmDialog } from '../../../store-web/src/features/dialogs';

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

const difference = (cents: number): string => {
  if (cents === 0) return 'Conferiu';
  return `${cents > 0 ? 'Sobrou' : 'Faltou'} ${formatMoney(Math.abs(cents))}`;
};

export const CashPage = () => {
  const [cash, setCash] = useState<Cash | null>(null);
  const { pending, run } = useAction();
  const refresh = useCallback(async () => setCash(await fetchCash()), []);

  useEffect(() => {
    refresh().catch(() => undefined);
  }, [refresh]);

  if (!cash) return <Skeleton />;
  const { current, history, counter, online } = cash;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const cents = toCents(String(new FormData(form).get('amount')));
    if (current && !(await confirmDialog(`Fechar o caixa com ${formatMoney(cents)} contados?`, 'Fechar caixa'))) return;
    void run(
      async () => {
        await (current ? closeCash(cents) : openCash(cents));
        await refresh();
        form.reset();
      },
      current ? 'Caixa fechado.' : 'Caixa aberto.',
    );
  };

  return (
    <div className="columns">
      <form className="panel" onSubmit={submit}>
        <h2>Estabelecimento · {current ? 'caixa aberto' : 'caixa fechado'}</h2>
        {current && (
          <>
            <p className="line-row">
              <span>Aberto em {dateTime.format(new Date(current.openedAt))}, com</span>
              <b>{formatMoney(current.openingCents)}</b>
            </p>
            <p className="line-row">
              <span>Dinheiro do balcão e das retiradas</span>
              <b>{formatMoney(current.cashSalesCents ?? 0)}</b>
            </p>
            <p className="total">
              <span>Esperado na gaveta</span>
              <strong>{formatMoney(current.expectedCents)}</strong>
            </p>
          </>
        )}
        <Field
          label={current ? 'Dinheiro contado na gaveta (R$)' : 'Troco inicial na gaveta (R$)'}
          name="amount"
          inputMode="decimal"
          pattern="\d{1,6}([.,]\d{1,2})?"
          required
        />
        <button type="submit" className="button" disabled={pending}>
          {current ? 'Fechar caixa' : 'Abrir caixa'}
        </button>
      </form>
      <div>
        {current && <Ranking title="Balcão neste caixa" totals={counter} labels={paymentLabels} />}
        <Ranking title="Loja virtual hoje" totals={online} labels={paymentLabels} />
        <p className="muted">
          Na gaveta entra só dinheiro: do balcão e das retiradas na loja. Pix e cartão não entram, e o dinheiro das entregas é conferido à parte.
        </p>
      </div>
      <section className="panel" aria-label="Fechamentos">
        <h2>Fechamentos</h2>
        {history.length === 0 && <p className="muted">Nenhum ainda.</p>}
        {history.map((session) => (
          <p className="line-row" key={session.id}>
            <span>
              {dateTime.format(new Date(session.openedAt))} · esperado {formatMoney(session.expectedCents)}
            </span>
            <b>{difference((session.countedCents ?? 0) - session.expectedCents)}</b>
          </p>
        ))}
      </section>
    </div>
  );
};
