const field = (id: string, value: string): string =>
  `${id}${String(value.length).padStart(2, '0')}${value}`;

const plain = (value: string, max: number): string =>
  value
    .normalize('NFD')
    .replace(/[^\x20-\x7E]/g, '')
    .trim()
    .slice(0, max);

export const crc16 = (value: string): string => {
  let crc = 0xffff;
  for (const char of value) {
    crc ^= char.charCodeAt(0) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
};

interface Charge {
  key: string;
  name: string;
  city: string;
  amountCents: number;
  reference: string;
}

export const pixCode = ({ key, name, city, amountCents, reference }: Charge): string => {
  const payload = [
    field('00', '01'),
    field('26', field('00', 'br.gov.bcb.pix') + field('01', key)),
    field('52', '0000'),
    field('53', '986'),
    field('54', (amountCents / 100).toFixed(2)),
    field('58', 'BR'),
    field('59', plain(name, 25)),
    field('60', plain(city, 15)),
    field('62', field('05', reference.replace(/[^A-Za-z0-9]/g, '').slice(0, 25))),
    '6304',
  ].join('');
  return payload + crc16(payload);
};
