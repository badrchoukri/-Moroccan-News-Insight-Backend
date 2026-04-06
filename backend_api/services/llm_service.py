"""Optional future: on-demand summarization using Groq / Cerebras / OpenRouter.

Keys are read from settings (GROQ_API_KEYS, CEREBRAS_API_KEYS, OPENROUTER_API_KEYS).
Do not log or return secret values.
"""

from backend_api.config import Settings


def summarize_cluster_stub(_settings: Settings, _cluster_id: int) -> None:
    """Placeholder for POST /clusters/{id}/summarize — implement via discovery_engine/summarizer."""
    raise NotImplementedError("Use discovery_engine pipeline or implement router here.")
