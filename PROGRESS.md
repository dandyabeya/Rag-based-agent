# Progress

Track your progress through the masterclass. Update this file as you complete modules - Claude Code reads this to understand where you are in the project.

## Convention
- `[ ]` = Not started
- `[-]` = In progress
- `[x]` = Completed

## Modules

### Module 1: App Shell + Observability

- [x] Project structure created (backend/, frontend/, supabase/migrations/)
- [x] Supabase schema (profiles, threads, messages, openai_files, RLS, pgvector)
- [x] FastAPI backend with CORS, health check, venv
- [x] OpenAI Responses API chat endpoints (create thread, list threads, send message, SSE streaming)
- [x] LangSmith tracing via @traceable
- [x] Frontend scaffolded (Vite + React + TypeScript + Tailwind v4 + shadcn/ui)
- [x] Auth UI (sign in / sign up)
- [x] Chat UI (thread list, message list, streaming message input)

**Status:** Code complete. Needs env vars + Supabase migration applied to run.

### Module 2: BYO Retrieval + Memory
- [ ] Architectural decision: Replace Responses API with Chat Completions API
- [ ] Ingestion UI (file upload, drag-and-drop)
- [ ] File storage (Supabase Storage)
- [ ] Chunking → embedding → pgvector
- [ ] Retrieval tool
- [ ] Chat Completions API (OpenRouter/Ollama)
- [ ] Chat history storage (stateless)
- [ ] Realtime ingestion status

### Module 3: Record Manager
- [ ] Content hashing
- [ ] Detect changes, skip duplicates

### Module 4: Metadata Extraction
- [ ] LLM-extracted structured metadata
- [ ] Filter retrieval by metadata

### Module 5: Multi-Format Support
- [ ] PDF/DOCX/HTML/Markdown via Docling
- [ ] Cascade deletes

### Module 6: Hybrid Search & Reranking
- [ ] Keyword + vector search
- [ ] RRF combination
- [ ] Reranking

### Module 7: Additional Tools
- [ ] Text-to-SQL tool
- [ ] Web search fallback

### Module 8: Sub-Agents
- [ ] Detect full-document scenarios
- [ ] Spawn isolated sub-agent
- [ ] Nested tool call display in UI
