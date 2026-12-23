const point = (radius: number, angle: number) => {
  const radians = (angle * Math.PI) / 180;
  return `${(500 + radius * Math.cos(radians)).toFixed(1)} ${(400 + radius * Math.sin(radians)).toFixed(1)}`;
};

const ticks = Array.from({ length: 26 }, (_, index) => {
  const angle = index * (360 / 26) + 5;
  const [from, to] = index % 2 ? [214, 232] : [330, 356];
  return `M${point(from, angle)}L${point(to, angle)}`;
}).join('');

interface Phrase {
  text: string;
  radius: number;
  from: number;
  to: number;
}

export const PhraseWheel = ({ phrases }: { phrases: Phrase[] }) => (
  <svg className="wheel" viewBox="0 0 1000 800" aria-hidden="true">
    <path className="wheel-ticks" d={ticks} />
    {phrases.map(({ text, radius, from, to }, index) => (
      <g key={text}>
        <path id={`phrase-${index}`} d={`M${point(radius, from)}A${radius} ${radius} 0 0 ${to > from ? 1 : 0} ${point(radius, to)}`} fill="none" />
        <text>
          <textPath href={`#phrase-${index}`} startOffset="50%" textAnchor="middle">
            {text}
          </textPath>
        </text>
      </g>
    ))}
  </svg>
);
