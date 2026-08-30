# SentinelOps

SentinelOps is a self-healing microservices platform demonstrating distributed systems, observability, and safe AI-driven incident remediation.

## Phase 1: Infrastructure

This phase establishes the foundational infrastructure, which includes:
- **3 FastAPI Microservices**: `order-service`, `payment-service`, and `inventory-service`.
- **PostgreSQL**: Relational database with persistent volume.
- **Redis**: In-memory data store for caching and counters (ephemeral).
- **RabbitMQ**: Message broker for inter-service communication (topic exchange).
- **Prometheus & Grafana**: Observability stack for monitoring service metrics.

### Getting Started

1. **Environment Setup**:
   Copy the example environment variables file and configure it if necessary (the defaults work out of the box).
   ```bash
   cp .env.example .env
   ```

2. **Start the Infrastructure**:
   Build and spin up the Docker Compose stack. Note that it will take a few moments for the databases to become healthy before the microservices start.
   ```bash
   docker-compose up -d --build
   ```

3. **Verify the Setup**:
   - Check the health of the services:
     - Order Service: `curl http://localhost:8001/health`
     - Payment Service: `curl http://localhost:8002/health`
     - Inventory Service: `curl http://localhost:8003/health`
   - View Prometheus Targets: `http://localhost:9090/targets` (All should be UP)
   - View Grafana: `http://localhost:3000`

### Chaos Engineering

The `payment-service` includes a chaos endpoint to simulate incidents for the upcoming self-healing agent to resolve.
- Toggle Failure Mode ON: `curl -X POST "http://localhost:8002/chaos/fail?enable=true"`
- Test the endpoint (should return 500s and experience artificial latency): `curl http://localhost:8002/pay`
- Toggle Failure Mode OFF: `curl -X POST "http://localhost:8002/chaos/fail?enable=false"`

After toggling on failure mode and making some requests, you should be able to see the error rates increase in Prometheus metrics.
