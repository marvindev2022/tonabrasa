import { ReactNode } from 'react';
import { brand } from '../brand';

const stickers = [
  { cell: 0, left: 16, top: 18, size: 96 },
  { cell: 1, left: 12, top: 56, size: 72 },
  { cell: 4, left: 82, top: 16, size: 96 },
  { cell: 5, left: 86, top: 52, size: 104 },
  { cell: 3, left: 20, top: 85, size: 88 },
  { cell: 7, left: 80, top: 84, size: 80 },
];

export const AuthLayout = ({ children }: { children: ReactNode }) => (
  <div className="auth">
    <header className="backdrop">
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
          }}
        />
      ))}
      <img className="mascot" src="/art/mascote.webp" alt={brand.name} />
      <p className="brand-tagline">{brand.tagline}</p>
    </header>
    <main className="form-side">{children}</main>
  </div>
);
