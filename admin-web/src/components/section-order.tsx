import { useState } from 'react';
import { reorderCategories } from '../features/catalog-api';
import { useCatalog } from '../features/use-catalog';

export const SectionOrder = () => {
  const { catalog, pending, change } = useCatalog();
  const [dragged, setDragged] = useState<number | null>(null);
  const [draft, setDraft] = useState<string[] | null>(null);
  const saved = catalog?.categories ?? [];
  const sections = draft ? draft.flatMap((id) => saved.filter((section) => section.id === id)) : saved;

  const move = (from: number, to: number) => {
    const ids = sections.map((section) => section.id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    setDraft(ids.join() === saved.map((section) => section.id).join() ? null : ids);
  };

  const save = async () => {
    if (await change(() => reorderCategories(sections.map((section) => section.id)))) setDraft(null);
  };

  return (
    <section className="panel" aria-label="Ordem das seções">
      <h2>Ordem das seções</h2>
      <p className="muted">Arraste ou use as setas. O site só muda depois de salvar.</p>
      <ol className="order">
        {sections.map((section, index) => (
          <li
            key={section.id}
            draggable={!pending}
            onDragStart={(event) => {
              event.dataTransfer.setData('text/plain', section.name);
              setDragged(index);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              if (dragged !== null && dragged !== index) move(dragged, index);
              setDragged(null);
            }}
          >
            <span aria-hidden="true">⠿</span>
            <span className="order-name">
              {section.name}
              {!section.active && ' (oculta)'}
            </span>
            <button type="button" className="move" aria-label={`Subir ${section.name}`} disabled={pending || index === 0} onClick={() => move(index, index - 1)}>
              ↑
            </button>
            <button type="button" className="move" aria-label={`Descer ${section.name}`} disabled={pending || index === sections.length - 1} onClick={() => move(index, index + 1)}>
              ↓
            </button>
          </li>
        ))}
      </ol>
      {draft && (
        <>
          <button type="button" className="button" disabled={pending} onClick={() => void save()}>
            Salvar ordem
          </button>
          <button type="button" className="button secondary" disabled={pending} onClick={() => setDraft(null)}>
            Cancelar
          </button>
        </>
      )}
    </section>
  );
};
