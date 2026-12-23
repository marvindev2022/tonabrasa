const stickers = [
  { cell: 0, left: 13, top: 17, size: 112 },
  { cell: 1, left: 24, top: 36, size: 76 },
  { cell: 2, left: 9, top: 52, size: 86 },
  { cell: 3, left: 17, top: 77, size: 104 },
  { cell: 4, left: 82, top: 15, size: 104 },
  { cell: 5, left: 91, top: 37, size: 116 },
  { cell: 6, left: 76, top: 57, size: 80 },
  { cell: 7, left: 87, top: 78, size: 90 },
  { cell: 8, left: 68, top: 88, size: 66 },
];

export const Stickers = () => (
  <>
    {stickers.map(({ cell, left, top, size }, index) => (
      <span
        key={cell}
        className="sticker"
        style={{
          left: `${left}%`,
          top: `${top}%`,
          width: size,
          backgroundPosition: `${(cell % 3) * 50}% ${Math.floor(cell / 3) * 50}%`,
          animationDelay: `-${index * 0.7}s`,
          translate: `calc(-50% - var(--pointer-x, 0) * ${14 + (index % 3) * 14}px) calc(-50% - var(--pointer-y, 0) * ${14 + (index % 3) * 14}px)`,
        }}
      />
    ))}
  </>
);
