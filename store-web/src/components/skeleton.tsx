const layouts = {
  metrics: { className: 'metrics', count: 4 },
  cards: { className: 'skeleton-list', count: 3 },
  tiles: { className: 'tiles', count: 12 },
};

export const Skeleton = ({ shape = 'cards' }: { shape?: keyof typeof layouts }) => (
  <div className={layouts[shape].className} role="status" aria-label="Carregando">
    {Array.from({ length: layouts[shape].count }, (_, index) => (
      <span key={index} className={`skeleton ${shape}`} />
    ))}
  </div>
);
