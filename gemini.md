# Project Constitution — Intelligent Test Planning Agent

> **Status:** Awaiting Discovery answers before schema definition

## Identity
An AI-powered test planning agent that connects to project management tools (Jira, ADO, X-Ray, etc.), fetches user stories/requirements by ID, and generates comprehensive test plans following a structured template.

## Data Schemas
> ⚠️ TO BE DEFINED after Discovery Questions are answered

## Behavioral Rules
> ⚠️ TO BE DEFINED after Discovery Questions are answered

## Architectural Invariants
- Follow A.N.T. 3-layer architecture (Architecture → Navigation → Tools)
- All business logic must be deterministic (no LLM guessing for critical paths)
- API credentials stored in `.env`, never hardcoded
- All intermediate files go to `.tmp/`
