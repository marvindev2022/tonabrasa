import './loading-screen.css';

export const LoadingScreen = () => (
  <main className="gate" role="status">
    <div className="roast" aria-hidden="true">
      <img className="roast-mascot" src="/art/brasinha-body.webp" alt="" />
      <img className="roast-mascot roast-arm" src="/art/brasinha-arm.webp" alt="" />
      <span className="grill">
        <img className="grill-skewer" src="/art/skewer.webp" alt="" />
        <img className="grill-skewer" src="/art/skewer.webp" alt="" />
      </span>
    </div>
    <p className="muted">Carregando informações</p>
  </main>
);
