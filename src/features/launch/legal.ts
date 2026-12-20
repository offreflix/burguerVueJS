import { LEGAL_ENTITY, LEGAL_VERSION, SUPPORT_EMAIL } from './constants'

export interface LegalSection {
  heading: string
  body: string[]
}
export interface LegalDoc {
  title: string
  description: string
  sections: LegalSection[]
}

export const LEGAL_NOTICE = `Texto-modelo — revisar com advogado antes de publicar. Versão ${LEGAL_VERSION}.`

const controller = `Controlador: ${LEGAL_ENTITY}. Contato do encarregado (DPO): ${SUPPORT_EMAIL}.`

export const TERMS: LegalDoc = {
  title: 'Termos de uso',
  description: 'Condições para uso da plataforma.',
  sections: [
    {
      heading: '1. Aceite',
      body: ['Ao criar uma conta ou usar a plataforma, você concorda com estes termos.'],
    },
    {
      heading: '2. O serviço',
      body: [
        'Oferecemos ferramentas para lojas de alimentação criarem cardápio, receberem pedidos e gerenciarem entregas.',
        'Nesta fase de demonstração, os dados ficam apenas no seu navegador e nenhum pagamento real é processado.',
      ],
    },
    {
      heading: '3. Contas e responsabilidades',
      body: [
        'Você é responsável pela veracidade dos dados e pela guarda de suas credenciais.',
        'A loja é responsável por preços, produtos, prazos, atendimento e obrigações fiscais perante seus clientes.',
      ],
    },
    {
      heading: '4. Planos, cobrança e cancelamento',
      body: [
        'Os planos e valores constam na página de planos. O cancelamento pode ser feito a qualquer momento.',
      ],
    },
    { heading: '5. Limitação de responsabilidade', body: ['[Definir com assessoria jurídica.]'] },
    { heading: '6. Foro', body: ['[Definir foro e legislação aplicável.]'] },
  ],
}

export const PRIVACY: LegalDoc = {
  title: 'Política de privacidade',
  description: 'Como tratamos dados pessoais conforme a LGPD.',
  sections: [
    { heading: '1. Quem somos', body: [controller] },
    {
      heading: '2. Dados que tratamos',
      body: [
        'Cadastro (nome, e-mail, telefone), dados de pedidos e entrega (endereço), preferências de consentimento e dados técnicos de uso, quando permitidos.',
      ],
    },
    {
      heading: '3. Finalidades e bases legais',
      body: [
        'Execução do contrato (pedidos e conta), cumprimento de obrigação legal, legítimo interesse (segurança) e consentimento (estatísticas e marketing).',
      ],
    },
    {
      heading: '4. Seus direitos (art. 18 da LGPD)',
      body: [
        'Confirmação, acesso, correção, anonimização, portabilidade, eliminação e revogação do consentimento.',
        'Exerça-os na Central de privacidade (/privacidade/meus-dados) ou pelo e-mail do encarregado.',
      ],
    },
    {
      heading: '5. Compartilhamento e retenção',
      body: ['[Listar operadores (hospedagem, pagamentos) e prazos de retenção.]'],
    },
    {
      heading: '6. Segurança',
      body: ['Adotamos controles técnicos e organizacionais, como isolamento de dados por loja.'],
    },
  ],
}

export const COOKIES: LegalDoc = {
  title: 'Política de cookies',
  description: 'Quais armazenamentos locais e cookies usamos.',
  sections: [
    {
      heading: '1. Essenciais',
      body: [
        'Sessão, carrinho, tema e preferência de consentimento. Necessários ao funcionamento; não dependem de consentimento.',
      ],
    },
    {
      heading: '2. Estatísticas',
      body: ['Medições anônimas de uso para melhorar o produto. Só são ativadas se você permitir.'],
    },
    {
      heading: '3. Marketing',
      body: ['Atualmente não utilizamos. Se passarmos a usar, pediremos seu consentimento.'],
    },
    {
      heading: '4. Como alterar',
      body: ['Você pode mudar suas escolhas a qualquer momento na Central de privacidade.'],
    },
  ],
}
