# AeroPark Confins - Sistema de Reservas

## Sobre o Projeto

O AeroPark Confins é um sistema de reservas para estacionamento de veículos, oferecendo diferentes tipos de vagas (galpão, coberta, descoberta) e serviços opcionais de lavagem.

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
