import { brand } from '../brand';
import { openingLines } from '../features/opening-hours';
import { useStoreInfo } from '../features/store-info';
import { Logo } from './logo';

export const Footer = () => {
  const info = useStoreInfo();
  const columns = [
    { title: 'Horário', lines: openingLines(info?.hours ?? null) },
    { title: 'Onde estamos', lines: info?.address ? [info.address] : [] },
    { title: 'Fale com a gente', lines: info?.phone ? [info.phone] : [] },
  ].filter((column) => column.lines.length);

  return (
    <footer className="footer">
      <div className="footer-columns">
        <div>
          <Logo />
          <p className="footer-name">
            {brand.firstName} {brand.lastName}
          </p>
          <p>{brand.tagline}</p>
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <h2>{column.title}</h2>
            {column.lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        ))}
      </div>
      <div className="footer-legal">
        <p>Venda de bebida alcoólica proibida para menores de 18 anos.</p>
        <p>
          {[info?.legalName, info?.document].filter(Boolean).join(' · ')}{' '}
          <a href="/termos">Termos de uso</a> · <a href="/privacidade">Privacidade</a>
        </p>
      </div>
    </footer>
  );
};
