# SITE DE RESERVAS AEROPARK

Sistema de reservas online para estacionamento AeroPark Confins.

## 🚀 Funcionalidades

- ✅ Sistema de reservas com cálculo automático de preços
- ✅ Geração de QR Code para acesso ao estacionamento
- ✅ Integração com Supabase (banco de dados)
- ✅ Envio de e-mails de confirmação via EmailJS
- ✅ Painel administrativo para gestão
- ✅ Sistema de preços dinâmicos (diário/semanal)
- ✅ Serviços opcionais (lavagem de veículos)
- ✅ Bloqueio de períodos para manutenção
- ✅ Design responsivo para mobile

## 📋 Pré-requisitos

- Node.js 18+ ou Bun
- Conta Supabase (gratuita)
- Conta EmailJS (gratuita)

## 🔧 Configuração

### 1. Clone o repositório

```bash
git clone https://github.com/seu-usuario/SITE-DE-RESERVAS-AEROPARK.git
cd SITE-DE-RESERVAS-AEROPARK
```

### 2. Instale as dependências

```bash
npm install
# ou
bun install
```

### 3. Configure as variáveis de ambiente

Copie o arquivo `.env.example` para `.env`:

```bash
cp .env.example .env
```

Edite o arquivo `.env` com suas credenciais:

```env
# Supabase
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-aqui

# EmailJS
VITE_EMAILJS_SERVICE_ID=seu-service-id
VITE_EMAILJS_TEMPLATE_ID_COMPANY=template-empresa
VITE_EMAILJS_TEMPLATE_ID_CLIENT=template-cliente
VITE_EMAILJS_PUBLIC_KEY=sua-public-key
```

## 🚀 Como Executar

### Desenvolvimento

```bash
npm run dev
# ou
bun run dev
```

O site estará disponível em `http://localhost:5173`

## 🗂️ Estrutura do Projeto

```
src/
├── components/        # Componentes React
├── pages/            # Páginas da aplicação
├── utils/            # Funções utilitárias
├── integrations/     # Integrações (Supabase)
└── config/           # Configurações

supabase/
└── migrations/       # Migrations do banco de dados
```

## 🔒 Segurança

⚠️ **IMPORTANTE**: Nunca commite arquivos com credenciais reais!

- Arquivos `.env` são ignorados pelo Git
- Use `.env.example` como template
- Service role keys devem ser usadas apenas no backend

## 📱 Sistema de Cálculo de Preços

### Tipos de Vaga

- **Galpão**: Vaga coberta e protegida
- **Coberta**: Vaga com cobertura
- **Descoberta**: Vaga ao ar livre

### Regras de Preço

- **Diária**: Preço para estadias < 7 dias
- **Semanal**: Preço promocional para 7+ dias
- **Taxa mínima**: R$ 30,00 para < 2 dias
- **Horas extras**: R$ 2,00/hora (máx 12h, depois vira diária completa)

### Serviços Opcionais

- Lavagem externa: R$ 30,00
- Lavagem completa: R$ 60,00

## 🛠️ Tecnologias

- **Frontend**: React + TypeScript + Vite
- **UI**: Tailwind CSS + shadcn/ui
- **Backend**: Supabase (PostgreSQL + RLS)
- **E-mail**: EmailJS
- **QR Code**: qrcode.react

## Sobre o Projeto

O AeroPark Confins é um sistema completo de reservas para estacionamento de veículos.

## Melhorias Implementadas

### 1. Otimização de Performance

- **Carregamento Único de Dados**: Os preços e períodos bloqueados são carregados apenas uma vez por sessão, reduzindo requisições desnecessárias ao servidor.
- **Sistema de Cache em Camadas**: Implementação de cache em memória, localStorage e fallback para valores padrão.
- **Memoização de Componentes**: O componente `BlockedPeriodWarningModal` foi memoizado para evitar re-renderizações desnecessárias.
- **Cálculo Otimizado de Preços**: Uso de `useMemo` para evitar recálculos desnecessários de preços.

### 2. Resiliência a Falhas de Conexão

- **Funcionamento Offline**: O sistema continua funcionando mesmo sem conexão com o banco de dados, usando dados em cache.
- **Cache de Longa Duração**: Dados são armazenados no localStorage com validade de 7 dias para uso offline.
- **Inicialização Robusta**: Script de inicialização que pré-carrega dados essenciais antes de renderizar a interface.

### 3. Melhorias na Verificação de Períodos Bloqueados

- **Comparação Precisa de Datas**: Correção na lógica de verificação de períodos bloqueados, considerando data e hora corretamente.
- **Pré-carregamento de Períodos**: Os períodos bloqueados são pré-carregados quando o componente de reserva é montado.

### 4. Integração com Banco de Dados

- **Suporte à Tabela `parking_prices`**: Integração com a tabela de preços no Supabase.
- **Políticas de Segurança**: Implementação de Row Level Security (RLS) para controle de acesso aos dados.

### 5. Melhorias na Experiência do Usuário

- **Feedback Visual**: Mensagens de erro mais claras e informativas.
- **Validação de Dados**: Verificação de datas e horários para garantir entradas válidas.
- **Interface Responsiva**: Adaptação para diferentes tamanhos de tela.

## Como Executar o Projeto

1. Clone o repositório
2. Instale as dependências:
   ```
   npm install
   ```
3. Inicie o servidor de desenvolvimento:
   ```
   npm run dev
   ```

## Estrutura do Projeto

- `src/components`: Componentes React da aplicação
- `src/utils`: Utilitários e serviços (cálculo de preços, verificação de períodos bloqueados)
- `src/integrations`: Integrações com serviços externos (Supabase)
- `src/scripts`: Scripts de inicialização e testes

## Tecnologias Utilizadas

- React
- TypeScript
- Supabase (Banco de dados e autenticação)
- Vite (Bundler)
- Tailwind CSS (Estilização)

## Contato

Para mais informações, entre em contato com a equipe do AeroPark Confins.
