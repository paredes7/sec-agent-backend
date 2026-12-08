# sec-agent-backend

Backend gateway y capa de persistencia en **NestJS + Prisma + PostgreSQL (Neon)** para la plataforma **Sec-Agent**. Orquesta el envío de contratos OpenAPI/Markdown hacia el motor de auditoría `sec-agent-engine` (FastAPI en `http://127.0.0.1:8000`), sincroniza su progreso en vivo y almacena el historial de auditorías y hallazgos (`CWE`, `CVSS`, certeza y `curl` reproducible) en Neon.

## Arquitectura de Módulos

- **`PrismaModule` / `PrismaService`** (`src/prisma/`): Conexión global a PostgreSQL (Neon) mediante `@prisma/client`.
- **`EngineClientModule` / `EngineClientService`** (`src/engine-client/`): Cliente HTTP hacia `sec-agent-engine` (`POST /api/v1/scans`, `POST /api/v1/scans/upload`, `GET /api/v1/scans/:id/status`, `GET /api/v1/scans/:id/report`, `POST /api/v1/scans/:id/cancel`, `GET /health`).
- **`ScansModule` / `ScansController` / `ScansService` / `dto/`** (`src/scans/`):
  - `POST /api/scans/upload`: Recibe archivo `.yaml`, `.yml`, `.json` o `.md`, lo reenvía a FastAPI y crea el registro `Scan` en Neon.
  - `POST /api/scans`: Inicia una auditoría enviando el texto del contrato como JSON.
  - `GET /api/scans`: Lista el historial de auditorías guardadas en Neon (soporta filtros `status` y `limit`).
  - `GET /api/scans/:id`: Sincroniza el progreso en vivo con FastAPI; cuando pasa a `COMPLETED`, descarga el reporte final y guarda transaccionalmente todos los `Finding` en Neon.
  - `POST /api/scans/:id/cancel`: Cancela una auditoría activa.
- **`FindingsModule` / `FindingsController` / `FindingsService` / `dto/`** (`src/findings/`):
  - `GET /api/findings`: Lista y filtra vulnerabilidades persistidas en Neon (`scanId`, `severity`, `cweId`, `limit`).
  - `GET /api/findings/:id`: Consulta el detalle completo de un hallazgo por UUID.
- **`HealthModule` / `HealthController` / `HealthService` / `dto/`** (`src/health/`): `GET /api/health` verifica la conexión a Neon (`SELECT 1`) y al motor Python.
- **Dashboard Web estático** (`public/index.html`): Servido en `http://localhost:3001` para operar la auditoría en vivo sin depender de Swagger.

## Variables de Entorno

Copia `.env.example` a `.env` y configura tu cadena de conexión de Neon:

```env
PORT=3001
ENGINE_BASE_URL=http://127.0.0.1:8000
DATABASE_URL="postgresql://USER:PASSWORD@HOST/neondb?sslmode=require"
```

## Comandos Útiles

```powershell
# Instalar dependencias
npm install

# Generar cliente Prisma y sincronizar tablas con Neon
npx prisma generate
npx prisma db push

# Ejecutar pruebas unitarias y build
npm test
npm run build

# Iniciar en modo desarrollo
npm run start:dev
```

## URLs al Iniciar

- **Dashboard Web**: `http://localhost:3001/`
- **Swagger UI**: `http://localhost:3001/docs`
- **Health Check**: `http://localhost:3001/api/health`
