import { Stickers } from '../components/stickers';

export const NotFoundPage = () => (
  <main className="not-found">
    <Stickers />
    <img className="not-found-mascot" src="/art/mascote.webp" alt="Brasinha" />
    <p className="code">404</p>
    <h1>Esse espeto não existe</h1>
    <p className="muted">O Brasinha procurou na grelha toda e não achou essa página.</p>
    <a className="button" href="/">
      Ver o cardápio
    </a>
    <button type="button" className="link" onClick={() => window.history.back()}>
      Voltar
    </button>
  </main>
);
