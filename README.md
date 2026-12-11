# Conta Certa

**Controle financeiro pessoal, simples e direto.**

Registre receitas e despesas, importe o extrato do seu banco (OFX) e veja para onde vai o seu dinheiro todo mês.

<p align="center">
  <img src="docs/dashboard.png" alt="Dashboard do Conta Certa" width="700">
</p>

## Funcionalidades

- **Lançamentos manuais**: adicione, edite e remova despesas e receitas. A descrição é opcional.
- **Importação de extrato OFX** em três etapas (enviar, revisar e confirmar), com detecção automática de duplicadas.
- **Categorias** de receita e despesa, cada uma com sua cor.
- **Regras automáticas**: ao trocar a categoria de um lançamento, você pode marcar "aplicar sempre" e as próximas transações com a mesma descrição já chegam categorizadas.
- **Dashboard mensal**: saldo, receitas, despesas, gráfico por categoria, gastos por dia e comparação com o mês anterior.
- **Filtros e busca** por mês, categoria, tipo e descrição.
- **Controle de acesso**: novos usuários solicitam acesso e só entram depois que o administrador aprova. O administrador pode recusar solicitações e remover o acesso de quem já usa o sistema.
- **Modo escuro** e layout responsivo para desktop e celular.

## Stack

| Camada | Tecnologias |
|---|---|
| Backend | Java 21, Spring Boot 3.5, Spring Security + JWT, Spring Data JPA, Flyway |
| Banco de dados | PostgreSQL 16 |
| Frontend | React 18, TypeScript, Vite, TanStack Query, Tailwind CSS, Recharts |
| Infra | Docker, Docker Compose, Nginx |

## Arquitetura

```mermaid
flowchart LR
    U([Navegador / Celular]) -->|HTTP :80| N

    subgraph Docker Compose
        N[frontend<br/>Nginx + React] -->|/api/*| B[backend<br/>Spring Boot :8080]
        B -->|JDBC| D[(db<br/>PostgreSQL 16)]
        D --- V[[volume pgdata]]
    end
```

## Como rodar

Pré-requisito: [Docker](https://www.docker.com/).

```bash
cp .env.example .env    # defina a senha do banco e o JWT_SECRET
docker compose up -d --build
```

Acesse **http://localhost** e clique em **Solicitar acesso**. A primeira conta criada vira o **administrador** e já entra liberada. As próximas ficam pendentes até serem aprovadas na página **Administração**.

> Para testar a importação, use os extratos de exemplo em `backend/src/test/resources/ofx/`.

### Comandos úteis

| Ação | Comando |
|---|---|
| Rodar | `docker compose up -d` |
| Parar | `docker compose down` |
| Ver logs do backend | `docker compose logs -f backend` |
| Atualizar após mudanças | `docker compose up -d --build` |
