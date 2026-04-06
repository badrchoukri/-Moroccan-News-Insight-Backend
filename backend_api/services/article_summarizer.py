"""Short per-article summaries for scraped rows (Groq if configured, else extractive fallback)."""

from __future__ import annotations

import re

from backend_api.config import Settings


def _extractive_fallback(title: str, text: str, max_chars: int = 420) -> str:
    raw = f"{title}. {text}".strip()
    raw = re.sub(r"\s+", " ", raw)
    if len(raw) <= max_chars:
        return raw
    cut = raw[:max_chars]
    last = max(cut.rfind("."), cut.rfind(" "), cut.rfind("،"))
    if last > max_chars // 2:
        cut = cut[: last + 1]
    return cut.rstrip() + "…"


def _first_groq_key(settings: Settings) -> str | None:
    for part in settings.groq_api_keys.split(","):
        k = part.strip()
        if k:
            return k
    return None


def summarize_article(
    settings: Settings,
    title: str,
    body: str,
    source: str = "",
) -> tuple[str, str]:
    """
    Returns (summary_text, provider_label).
    provider_label is 'groq', 'extractive', or 'error'.
    """
    text = (body or "").strip()
    if not text and not title:
        return "", "extractive"

    key = _first_groq_key(settings)
    if not key:
        return _extractive_fallback(title, text), "extractive"

    try:
        from groq import Groq

        client = Groq(api_key=key)
        chunk = f"{title}\n\n{text}"[:6000]
        system = (
            "Tu es un rédacteur de presse. Résume l'article en 2 à 4 phrases factuelles, "
            "sans formule d'introduction ('Cet article…'). Réponds en français si l'article est en français, "
            "sinon dans la langue du texte."
        )
        r = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": f"Source: {source}\n\n{chunk}"},
            ],
            temperature=0.2,
            max_tokens=320,
        )
        out = (r.choices[0].message.content or "").strip()
        if out:
            return out, "groq"
    except Exception:
        pass

    return _extractive_fallback(title, text), "extractive"
