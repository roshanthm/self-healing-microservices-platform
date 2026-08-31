# SentinelOps

SentinelOps is a demonstration of a self-healing microservices architecture driven by a safe, bounded LLM agent. It pairs standard observability with an autonomous agent that detects anomalies, correlates logs with runbooks via RAG, and safely executes predefined remediation actions.

## Architecture

```text
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│  Order Service  │       │ Payment Service │       │Inventory Service│
└───────┬─────────┘       └───────┬─────────┘       └───────┬─────────┘
        │                         │                         │
        └─────────────┬───────────┴─────────────┬───────────┘
                      ▼                         ▼
               ┌────────────┐             ┌────────────┐
               │ Prometheus │             │  RabbitMQ  │
               └──────┬─────┘             └─────┬──────┘
                      │                         │
                      ▼                         ▼
               ┌───────────────────────────────────────┐
               │             AI Agent                  │
               │  (LLM + RAG + Bounded Action Space)   │
               └──────────────────┬────────────────────┘
                                  │
                                  ▼
                        ┌──────────────────┐
                        │ Live Dashboard   │
                        └──────────────────┘
```

## Safety Mechanisms

To prevent the LLM from taking destructive actions, SentinelOps employs several safety constraints:
1. **Bounded Action Space**: The LLM cannot execute arbitrary shell commands. It can only select from a hard-coded `Enum` of allowed actions (e.g., `RESTART_SERVICE`, `CLEAR_CACHE`).
2. **Circuit Breaker**: The agent will not endlessly loop on the same incident.
3. **Structured Outputs**: The agent's output is forced into a strict Pydantic schema before execution, ensuring predictable behavior.

## Quick Start

You can bring up the entire stack with a single command.

```bash
# Start all services, databases, the AI agent, and the dashboard
make up

# View the dashboard
# Open http://localhost:3001 in your browser

# Inject chaos to trigger a self-healing event
make chaos-db-lock
make chaos-memory-leak
make chaos-service-drop

# View live logs
make logs

# Stop everything
make down
```

## How It Works

1. **Chaos Injection**: Calling one of the chaos targets toggles failure modes in the microservices (e.g., memory leak simulation, database lock).
2. **Detection**: The microservice begins emitting failure events to RabbitMQ.
3. **Diagnosis**: The `ai-agent` consumes the event, retrieves relevant runbook documentation via a local pgvector database (RAG), and prompts the LLM.
4. **Remediation**: The LLM determines the root cause and selects a valid remediation action (like restarting the affected container).
5. **Observation**: Watch the live dashboard update in real-time as the incident transitions from "escalated" to "resolved", complete with the agent's reasoning trace and an auto-generated post-mortem.
