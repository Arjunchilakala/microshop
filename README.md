# Microshop

A small microservices e-commerce demo used as the backbone for practicing Cloud, DevOps, and MLOps
end-to-end. The application itself is intentionally simple — the value is in the infrastructure,
automation, and operational tooling built around it. See `docs/` (added in later phases) for the
full phase-by-phase plan.

## Architecture (Phase 0)

```
 Browser
   |
   |-- GET /            --> frontend (Next.js)
   |-- GET /products     --> catalog-api (FastAPI)
   |-- POST /orders       --> orders-api (FastAPI) --publish--> kafka --consume--> notifications-worker
```

- **frontend** — Next.js storefront. Lists products, submits orders.
- **catalog-api** — FastAPI service serving a static product catalog.
- **orders-api** — FastAPI service that accepts orders and publishes an `orders` event to Kafka.
- **notifications-worker** — consumes the `orders` topic and logs a notification per order.
- **kafka** — single-node KRaft broker (no separate Zookeeper), used as the event bus between
  `orders-api` and `notifications-worker`.

Browser-facing services are reached via published host ports (`localhost:3000/8001/8002`).
Service-to-service traffic (`orders-api`/`notifications-worker` → `kafka`) uses Docker Compose's
internal network and DNS (`kafka:9092`) — these two are separate network boundaries and are not
interchangeable.

## Running locally

Requires Docker Desktop.

```bash
docker compose up -d --build
```

This builds and starts all five containers. Once healthy:

- Storefront: http://localhost:3000
- Catalog API: http://localhost:8001/products
- Orders API: http://localhost:8002/health

Place an order through the storefront, then check that it was received:

```bash
docker compose logs notifications-worker
```

Tear down:

```bash
docker compose down
```

## Project status

Phase 0 (local, Docker Compose) — complete. See the project plan for the full phase roadmap
(Terraform/EKS, Helm/ArgoCD GitOps, observability, security hardening, Tekton migration, and the
MLOps/AIOps phases).
