# Order Service

The **public entry point** of the Food Delivery microservices project. It exposes the REST API that customers hit to place orders, persists them, and kicks off the fulfillment pipeline.

Part of the [food-delivery](https://github.com/ARJ99/food-delivery.git) umbrella repo (attached as a git submodule). See the parent README for the full architecture, setup and event flow.

## What it does

1. Exposes **`POST /orders`** — the only HTTP endpoint in the system.
2. Saves the order to its own `orders` table (Neon Postgres via Drizzle ORM) with status `pending`.
3. Emits an **`order_created`** event to the `kitchen_queue` (RabbitMQ), which kitchen-service consumes.
4. Returns `{ success: true, orderId }` to the caller immediately — fulfillment happens asynchronously.

It runs as a standard NestJS HTTP application (the other services in the system are pure RabbitMQ microservices).

## API

```bash
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{"customerName": "Alice", "item": "Pizza", "quantity": 2}'
```

Response:

```json
{ "success": true, "orderId": "<uuid>" }
```

## Tech

- NestJS (HTTP, `@nestjs/platform-express`)
- RabbitMQ client via `@nestjs/microservices` (`ClientsModule`, `Transport.RMQ`)
- Drizzle ORM + Neon Postgres (`@neondatabase/serverless`)
- pnpm, Jest, oxlint

## Data model

`orders` table: `id` (uuid), `customerName`, `item`, `quantity`, `status` (default `pending`), `createdAt`.

Schema lives in `src/db/schema.ts`; migrations in `drizzle/`.

## Setup

```bash
pnpm install
```

Create a `.env` file:

```env
DATABASE_URL=postgresql://<user>:<password>@<host>/<dbname>?sslmode=require
PORT=3000
```

Requirements: a RabbitMQ broker running at `amqp://localhost:5672` (see the parent repo's `docker-compose.yaml`).

## Migrations

```bash
pnpm run db:gen    # generate migration from schema changes
pnpm run db:mig    # apply migrations
```

## Run

```bash
pnpm run start:dev    # watch mode (default port 3000)
pnpm run start:prod   # production
```

## Tests

```bash
pnpm run test
pnpm run test:e2e
pnpm run test:cov
```

## Event contracts

| Direction | Event | Queue | Payload |
|---|---|---|---|
| Emits | `order_created` | `kitchen_queue` | `{ orderId, customerName, item, quantity }` |
