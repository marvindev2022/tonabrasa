import { brand } from '../brand';
import { Footer } from '../components/footer';
import { useStoreInfo } from '../features/store-info';

const documents = {
  privacy: {
    title: 'Privacidade',
    sections: [
      ['Quais dados guardamos', 'Nome, e-mail, celular, endereços de entrega e o histórico dos seus pedidos. No balcão, o celular informado serve para a fidelidade. Se você ativar as notificações, o número e o status do pedido passam pelo serviço de avisos do seu navegador. A senha é guardada de forma cifrada e irreversível.'],
      ['Para que usamos', 'Para identificar você, preparar e entregar os pedidos, avisar sobre o andamento e calcular o desconto de fidelidade.'],
      ['Com quem compartilhamos', 'Não vendemos seus dados. Ao digitar o CEP, ele é enviado ao serviço ViaCEP para preencher o endereço. Na entrega, a rua, o número e a cidade são enviados ao OpenStreetMap para calcular a distância.'],
      ['Seus direitos', 'Você pode ver e corrigir seus dados e excluir a conta em Minha conta. Pedidos já feitos são mantidos sem identificação, para os registros da loja.'],
    ],
  },
  terms: {
    title: 'Termos de uso',
    sections: [
      ['Pedidos', 'O pedido com Pix fica reservado por 30 minutos aguardando o pagamento e é cancelado depois desse prazo.'],
      ['Pagamento', 'Pagando pelo site, o preparo começa depois que a loja confirma o Pix. Você também pode pagar na entrega ou na retirada.'],
      ['Cancelamento', 'Você pode cancelar pelo site enquanto o pedido não está em preparo nem pago. Depois disso, fale com a loja.'],
      ['Fidelidade', 'A cada 10 pedidos pelo site concluídos, o próximo tem desconto de 50% do valor médio dos produtos desses pedidos, limitado ao valor dos produtos da compra.'],
      ['Bebidas alcoólicas', 'A venda é proibida para menores de 18 anos.'],
    ],
  },
};

export const LegalPage = ({ kind }: { kind: keyof typeof documents }) => {
  const info = useStoreInfo();
  const { title, sections } = documents[kind];
  const responsible = [info?.legalName, info?.document, info?.address, info?.phone].filter(Boolean).join(' · ');

  return (
    <>
      <main className="page legal">
        <a href="/">← Cardápio</a>
        <h1>{title}</h1>
        {sections.map(([heading, text]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <p>{text}</p>
          </section>
        ))}
        <section>
          <h2>Responsável</h2>
          <p>
            {brand.firstName} {brand.lastName}
            {responsible && ` · ${responsible}`}
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
};
