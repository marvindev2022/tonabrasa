const messages: [RegExp, string][] = [
  [/Wrong code\|(\d+)/, 'Código errado. Tentativas restantes: $1.'],
  [/Code locked/, 'Muitas tentativas. Ligue para a loja.'],
  [/already taken/, 'Outro entregador já pegou um desses pedidos.'],
  [/current run/, 'Termine a rota atual antes de começar outra.'],
];

export const deliveryError = (error: unknown): Error => {
  const { message } = error as Error;
  const match = messages.find(([pattern]) => pattern.test(message));
  return new Error(match ? match[1].replace('$1', message.split('|')[1] ?? '') : 'Não deu certo. Tente de novo.', { cause: error });
};
