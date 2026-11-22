
// store.jsx - valores iniciais (so aparecem se o documento do Firestore ainda nao existir)
export const CONDOMINIO_UNICO = 'ubatuba-country'

export const RUAS_INICIAIS = [
  'Rua das Palmeiras',
  'Rua das Mangueiras',
  'Rua das Pitangueiras',
  'Rua dos Ipês',
]

export const MORADORES_INICIAIS = []

export const ENCOMENDAS_INICIAIS = []

// Empresas usadas no <select> e nos chips da Portaria (Portaria.jsx)
// O 1o e o padrao (useState('Correios')) e o ultimo abre o campo "digitar"
export const EMPRESAS = [
  'Correios',
  'Mercado Livre',
  'Amazon',
  'Shopee',
  'Jadlog',
  'Loggi',
  'Transportadora',
  'Outra - digitar',
]
