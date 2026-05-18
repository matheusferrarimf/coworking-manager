# Coworking Manager

Sistema simples de gestao para um pequeno coworking. A aplicacao permite cadastrar, consultar e remover reservas de espacos como mesa compartilhada, sala de reuniao e sala privativa.

## Tecnologias utilizadas

- Node.js
- Express
- PostgreSQL
- Docker
- Docker Compose
- HTML, CSS e JavaScript

## Arquitetura

O projeto usa dois containers principais:

- `app`: aplicacao web em Node.js, disponivel na porta `3000`.
- `db`: banco PostgreSQL, acessado internamente pelo hostname `db`.

Os containers ficam na rede Docker `coworking_network`. O banco usa o volume `postgres_data`, garantindo que as reservas continuem salvas mesmo depois de reiniciar os containers.

## Portas utilizadas

- Aplicacao web: `http://localhost:3000`
- PostgreSQL: porta `5432` apenas dentro da rede Docker, pelo hostname `db`

## Estrutura

```text
.
├── app/
│   ├── public/
│   └── src/
├── Dockerfile
├── docker-compose.yml
├── README.md
├── .env
└── evidencias/
```

## Variaveis de ambiente

As variaveis ficam no arquivo `.env`:

```env
POSTGRES_USER=coworking_user
POSTGRES_PASSWORD=coworking_pass
POSTGRES_DB=coworking_db
APP_PORT=3000
DOCKERHUB_USER=seu-usuario
```

Antes de publicar no DockerHub, troque `DOCKERHUB_USER=seu-usuario` pelo seu usuario real do DockerHub.

## Como executar com Docker Compose

Na raiz do projeto, execute:

```bash
docker compose up -d --build
```

Acesse a aplicacao:

```text
http://localhost:3000
```

Para acompanhar os logs:

```bash
docker compose logs -f
```

Para parar os containers sem apagar o volume:

```bash
docker compose down
```

## Comandos uteis para evidencias

Build da imagem:

```bash
docker build -t seu-usuario/coworking-manager:latest .
```

Listar imagens:

```bash
docker images
```

Subir com Compose:

```bash
docker compose up -d --build
```

Listar containers:

```bash
docker ps
```

Listar volumes:

```bash
docker volume ls
```

Testar status da comunicacao entre app e banco:

```bash
curl http://localhost:3000/api/status
```

## Teste de persistencia

1. Execute `docker compose up -d --build`.
2. Acesse `http://localhost:3000`.
3. Cadastre uma reserva.
4. Pare os containers com `docker compose down`.
5. Suba novamente com `docker compose up -d`.
6. A reserva cadastrada deve continuar aparecendo na tela.

Para apagar os dados do banco durante testes:

```bash
docker compose down -v
```

## Publicacao no DockerHub

Faca login:

```bash
docker login
```

Gere a imagem usando seu usuario:

```bash
docker build -t seu-usuario/coworking-manager:latest .
```

Envie para o DockerHub:

```bash
docker push seu-usuario/coworking-manager:latest
```

Depois disso, inclua na pasta `evidencias/` um print da pagina publica da imagem no DockerHub.
