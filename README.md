# Campus Lab Supply

Cross-Application REST API Integration · Team Project IT

- Student ID: **73701**
- Partner student ID: **72930**
- Application: https://campus-supply-73701.surprisingpatio33.chatgpt.site
- Partner application: https://campus-supply-72930.surprisingpatio33.chatgpt.site
- Partner repository: https://github.com/vistula-team-project-72930/Cross-Application-REST-Integration

Manage the local catalogue in the browser or through the JSON API. The supplier section displays read-only products retrieved by this application's backend from Campus Stationery. Each deployment uses its own D1 database. Prices are in PLN and stored as integer cents.

```mermaid
flowchart LR
    UA[Browser 73701] --> A[Campus Lab Supply backend]
    UB[Browser 72930] --> B[Campus Stationery backend]
    A --> DA[(D1 database 73701)]
    B --> DB[(D1 database 72930)]
    A -->|HTTPS GET /api/products| B
    B -->|HTTPS GET /api/products| A
```

The browser calls its own `/api/external-products`. The backend calls the supplier's public `/api/products` and validates the JSON. A 2.5-second timeout or a malformed response yields `available: false`, an empty supplier list and an explanatory message. Local CRUD continues to use the local database. Product IDs are scoped to their source.

## Run locally

With Node.js 22+ and npm installed, run the following from the repository. Wrangler creates a local SQLite-backed D1 database and serves the same Worker used in production.

```sh
node build.mjs
npx wrangler d1 migrations apply DB --local
npx wrangler dev --local
```

Open http://localhost:8787. For two local instances, give the second one a different port with `--port 8788`, set each `partnerUrl` in its own `settings.json` to the other instance's URL and rebuild both. Local D1 state is scoped to each checkout. The live sites use the same schema with separate managed D1 bindings.

## REST API

| Method | Path | Successful result |
|---|---|---|
| GET | `/api/products` | 200, array of local products |
| GET | `/api/products?name=notebook` | 200, filtered local array |
| GET | `/api/products/{id}` | 200, one local product |
| POST | `/api/products` | 201, stored product and Location header |
| PUT | `/api/products/{id}` | 200, replacement product |
| DELETE | `/api/products/{id}` | 204, empty body |
| GET | `/api/external-products` | 200, supplier availability and products |
| GET | `/api/info` | 200, student ID, name and version |
| GET | `/health` | 200, when the local database is readable |

POST and PUT take `application/json`. Required fields are name, price and quantity. Description defaults to an empty string. Price is nonnegative with up to two decimals. Quantity is a nonnegative integer. Invalid input returns 400, an unsupported request body format returns 415 and a missing record returns 404.

```sh
curl -i https://campus-supply-73701.surprisingpatio33.chatgpt.site/api/products
curl -i https://campus-supply-73701.surprisingpatio33.chatgpt.site/api/external-products
curl -i -X POST http://localhost:8787/api/products -H 'Content-Type: application/json' --data '{"name":"Notebook","description":"A5 ruled","price":12.5,"quantity":10}'
```

Example POST result:

```json
{"id":1,"name":"Notebook","description":"A5 ruled","price":12.5,"quantity":10}
```

Use the returned ID for the detail, PUT and DELETE routes. A supplier response has the following shape:

```json
{"source":"Campus Stationery","available":true,"products":[{"id":1,"name":"Sample product","description":"","price":3.75,"quantity":20}],"message":"Supplier catalogue is up to date."}
```

This classroom catalogue uses public demonstration writes. Use sample products only. Evidence of the public integration is stored in [doc/](doc/).

## Platon submission

Submit your repository, your application and your partner's application:

1. https://github.com/vistula-team-project-73701/Cross-Application-REST-Integration
2. https://campus-supply-73701.surprisingpatio33.chatgpt.site
3. https://campus-supply-72930.surprisingpatio33.chatgpt.site
