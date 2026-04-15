# Backend Implementation Plan: US-002 Tenant persistence and request context

## 1. Header

Fuente: `specs/user-stories/US-002-tenant-persistence-and-request-context.md`.

## 2. Overview

- **Alcance:** Introducir **Prisma + PostgreSQL** para la tabla **`tenant`**, **seed** minimo, **contexto de request** con `tenantId` accesible al codigo de aplicacion, **estrategia dev** (`X-Tenant-Id` validada contra BD bajo condiciones estrictas), **ruta de prueba** que demuestra el contexto, y **documentacion del claim JWT** para US-010. `GET /api/v1/health` permanece **sin** tenant.
- **Fuera de alcance:** Keycloak/JWT completo (US-010), CRUD publico de tenants, middleware que reescriba automaticamente todas las queries Prisma.
- **Dominio:** Cimiento multi-tenant; sin `job` / `candidate` aun.

## 3. Architecture context

- **Organizacion sugerida** (nombres ajustables; mantener SRP):
  - **Cliente Prisma:** singleton exportado o factoria en `backend/src` (p. ej. `lib/prisma.ts`) con `$connect` al arranque si aplica.
  - **Modulo `tenancy/`:** contexto por request, resolucion dev, puerto de lectura de tenant, middleware, router de demostracion.
- **Archivos existentes:** `backend/src/index.ts` monta Express; la ruta de health (US-001) **no** exige tenant.
- **Multi-tenant:** en esta US el **aislamiento** se demuestra por **contexto + validacion de existencia** del tenant; las tablas de negocio futuras anadiran `tenant_id` FK y usaran el contexto en repositorios.

### SRP — casos de uso y puertos (inbound / outbound)

| Componente | Rol |
| :--- | :--- |
| **`FindTenantByIdPort`** (out) | `findById(id: string): Promise<Tenant \| null>` (o boolean exists). |
| **`FindTenantByIdService`** | Implementa la unica operacion de lectura necesaria para validar el UUID (equivalente a un **query use case** acotado). |
| **`TenantContextStore`** | Lee/escribe `tenantId` en **AsyncLocalStorage** (Node) o equivalente por request. Una responsabilidad: **estado de tenant en la solicitud**. |
| **`resolveDevTenantMiddleware`** | Si la ruta lo requiere y modo dev habilitado, lee cabecera, delega en `FindTenantByIdService`, asigna contexto o responde 4xx. **No** acoplar Prisma al router mas alla de invocar el caso de uso. |
| **Router `GET /api/v1/tenancy/context`** | Depende de **`GetCurrentTenantContextUseCase`** (in) que solo lee el contexto y devuelve DTO — evita logica en el handler HTTP. |

**Excepcion justificada:** no hace falta el paquete de **cinco** casos de uso CRUD para `tenant` (sin ABM en esta US). Si mas adelante hay pantalla admin de tenants, aplicar `docs/07` admin.

### 3.1 Admin / CRUD entity checklist

No hay ABM de entidad administrada en US-002. **Omitido.**

## 4. API contract

### Rutas

| Metodo | Ruta | Auth / tenant | Exito | Errores |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Ninguno | 200 JSON US-001 | — |
| `GET` | `/api/v1/tenancy/context` | Requiere tenant resuelto (middleware) | `200` `{ "tenantId": "<uuid>" }` | `400` / `403` con `code`: `TENANT_REQUIRED`, `TENANT_INVALID` (mensaje controlado, opcional `traceId`) |

**Desarrollo (solo si `NODE_ENV=development` o `TENANT_DEV_HEADER=true`):**

- Cabecera `X-Tenant-Id: <uuid>` obligatoria para `/api/v1/tenancy/context`.
- Validar formato UUID y existencia en tabla `tenant`.

**Produccion (hasta US-010):**

- Comportamiento documentado: si no hay JWT, el middleware debe **rechazar** con `403` / `401` (elegir uno y documentar) **sin** aceptar `X-Tenant-Id`, salvo que un **API gateway** de confianza inyecte el header (fuera de alcance MVP).

### Contrato JWT (US-010) — documentar en codigo + `docs/07`

- **Claim:** `tenant_id` (string UUID), presente en **access token** de usuarios de negocio tras US-010.
- **Extractor futuro:** middleware alternativo que lea del payload JWT verificado en lugar de la cabecera dev.

## 5. Datos (Prisma)

**Modelo `Tenant`** (mapear a snake_case en BD con `@map`):

- `id` `Uuid` `@id @default(uuid())`
- `name` `String`
- `plan` enum `FREE` \| `PRO` (`@map` a `free`/`pro` si se usa enum nativo Postgres)
- `createdAt`, `updatedAt` `DateTime`
- `deletedAt` `DateTime?` opcional soft delete alineado a `docs/08.data.md`

**Seed:** al menos un tenant fijo (UUID conocido para documentacion en `README.md` o `backend/.env.example` comentado) para pruebas locales.

**Migracion inicial:** `prisma migrate dev` nombre sugerido `init_tenant`.

## 6. Estructura de carpetas sugerida (`backend/`)

```text
backend/
  prisma/
    schema.prisma
    seed.ts
    migrations/...
  src/
    index.ts                    # app.listen, montaje de routers y middleware
    tenancy/
      api/
        tenancy.routes.ts       # GET /api/v1/tenancy/context
      application/
        ports/
          in/
            get-current-tenant-context.use-case.ts
          out/
            find-tenant-by-id.port.ts
        services/
          find-tenant-by-id.service.ts
          get-current-tenant-context.service.ts
      tenant-context.ts         # AsyncLocalStorage + helpers
      middleware/
        resolve-dev-tenant.ts
      infrastructure/
        persistence/
          tenant.prisma-adapter.ts
```

Ajustar imports y nombres a convencion del repo (kebab-case archivos).

## 7. Implementation steps

### Step 0: Branch

- `git pull origin main` → `git checkout -b feature/US-002-tenant-prisma-context`

### Step 1: Prisma y BD

- Dependencias: `prisma`, `@prisma/client`.
- `DATABASE_URL` en `backend/.env.example` (y documentar en `README.md`).
- Definir `schema.prisma` con modelo `Tenant`; generar migracion y **seed**.
- Scripts en `backend/package.json`: `prisma:generate`, `prisma:migrate`, `prisma:seed` (segun estandar Prisma).

### Step 2: Cliente Prisma

- Instancia unica de `PrismaClient` (evitar multiples conexiones en dev con hot reload; patron recomendado en docs de Prisma para Express).

### Step 3: Tenancy — puertos y servicios

- Implementar `FindTenantByIdPort` + adapter Prisma + `FindTenantByIdService`.
- `TenantContextStore` con AsyncLocalStorage: `runWithTenant`, `getTenantIdOrThrow`.
- `resolveDevTenantMiddleware` solo en rutas que lo requieran (no en `/api/v1/health`).

### Step 4: Router tenancy

- `GET /api/v1/tenancy/context` con middleware dev + `GetCurrentTenantContextUseCase`.

### Step 5: Cableado en `index.ts`

- Montar routers; asegurar **health** no pasa por middleware de tenant.

### Step 6: Tests (Jest)

- **Unit:** `FindTenantByIdService` con Prisma mock.
- **Integration (recomendado):** `supertest` contra `app` con header `X-Tenant-Id` y BD de test o Postgres en Docker.
- **Regresion:** tests de health (US-001) siguen verdes.

### Step 7: Documentacion

- **`docs/08.data.md`:** solo si el esquema real difiere.
- **`docs/07.code_and_technical_design.md`:** multi-tenant request context + claim `tenant_id` para US-010.
- **`README.md`:** arranque con Docker Postgres, migraciones, seed, ejemplo `curl` con `X-Tenant-Id` para `/api/v1/tenancy/context`.

### Step 8: CI

- `prisma generate` antes de `build`; job con Postgres si los tests de integracion lo requieren.

## 8. Testing checklist

- [ ] Migraciones aplican en entorno limpio.
- [ ] Seed crea tenant verificable.
- [ ] `curl /api/v1/health` sin header → 200.
- [ ] `curl /api/v1/tenancy/context` con `X-Tenant-Id` valido (dev) → 200 y `tenantId` correcto.
- [ ] UUID inexistente o sin header (dev) → 4xx con `code` estable.
- [ ] `npm test` y `npm run build` en `backend/` OK.

## 9. Security and compliance

- Cabecera `X-Tenant-Id` **solo** con flag/entorno dev; produccion sin JWT debe **fallar** de forma clara en rutas protegidas.
- No registrar valores de cabecera en logs en produccion.

## 10. Dependencies / migrations

- Nuevas: `prisma`, `@prisma/client`.
- Primera migracion SQL para `tenant`.

## 11. Verification

- PR a `main`; CI verde cuando exista; sin secretos en repo (solo `.env.example`).
