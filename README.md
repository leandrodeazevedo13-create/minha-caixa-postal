# Minha Caixa Postal - V5 PWA - Versão Final de Teste

## Rodar
npm install
npm run dev

## Publicar na Vercel
npm run build
Suba a pasta dist na Vercel ou conecte o GitHub

## Firebase (próximo passo)
Trocar o store.js por Firestore. Estrutura pronta: moradores, encomendas, ruas, porteiros, config

## Dados de teste já dentro
- 3 moradores: Leandro Azevedo (Corvina 1), Leonardo (Pescada 101), Raulberto Miranda (Garoupa 15)
- 3 encomendas aguardando: Shopee, Mercado Livre, Correios

## Fluxo novo
1. Código de barras no COMEÇO - leitor, câmera ou digitar
2. Buscar morador - digita nome e preenche rua/casa/WhatsApp automático
3. Empresa - lista completa + digitar outra
4. Foto obrigatória
5. Salvar - opção WhatsApp acumular / enviar / não enviar

## Tela de descanso
Botão no topo. Mostra encomendas em estoque. Botão Sair do descanso desativa na hora.
