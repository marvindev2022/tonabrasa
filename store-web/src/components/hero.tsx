import { brand } from '../brand';
import { useParallax } from '../features/use-parallax';
import { GreetingMascot } from './greeting-mascot';
import { PhraseWheel } from './phrase-wheel';
import { Stickers } from './stickers';

export const Hero = () => {
  const area = useParallax<HTMLElement>();

  return (
    <header className="hero" id="topo" ref={area}>
      <PhraseWheel phrases={brand.phrases} />
      <Stickers />
      <h1 className="mascot">
        <GreetingMascot alt={`Brasinha, mascote da ${brand.firstName} ${brand.lastName}`} />
      </h1>
      <a className="down" href="#cardapio" aria-label="Ver o cardápio">
        ↓↓↓
      </a>
    </header>
  );
};
