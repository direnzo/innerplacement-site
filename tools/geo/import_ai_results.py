#!/usr/bin/env python3
import argparse
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[2]
CONFIG_PATH = ROOT / "tools/geo/config.json"
LATEST_PATH = ROOT / "tools/geo/ai-results/latest.json"


def domain(value: str) -> str:
    candidate = value.strip()
    if not candidate:
        return ""
    parsed = urlparse(candidate if "://" in candidate else f"https://{candidate}")
    return (parsed.hostname or "").lower().removeprefix("www.")


def normalize_run(run: dict[str, Any], index: int, prompts: set[str]) -> dict[str, Any]:
    prompt = str(run.get("prompt", "")).strip()
    engine = str(run.get("engine", "")).strip()
    answer = str(run.get("answer", "")).strip()
    cited_domains = sorted({domain(str(item)) for item in run.get("citedDomains", []) if domain(str(item))})
    mentioned_brands = sorted({str(item).strip() for item in run.get("mentionedBrands", []) if str(item).strip()})
    if not prompt:
        raise ValueError(f"run {index}: prompt é obrigatório")
    if prompt not in prompts:
        raise ValueError(f"run {index}: prompt não está em tools/geo/config.json")
    if not engine:
        raise ValueError(f"run {index}: engine é obrigatório")
    providers = {str(provider).casefold() for provider in json.loads(CONFIG_PATH.read_text(encoding="utf-8")).get("aiProviders", [])}
    if providers and engine.casefold() not in providers and not engine.casefold().startswith(tuple(f"{provider} " for provider in providers)):
        raise ValueError(f"run {index}: engine não está em aiProviders; use ChatGPT, Claude ou Perplexity, opcionalmente com a identificação do modelo")
    if not answer and not mentioned_brands:
        raise ValueError(f"run {index}: informe answer ou mentionedBrands")
    return {
        "prompt": prompt,
        "engine": engine,
        "answer": answer,
        "citedDomains": cited_domains,
        "mentionedBrands": mentioned_brands,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Valida e importa respostas de IAs para o relatório GEO semanal.")
    parser.add_argument("input", type=Path, help="JSON com a propriedade runs.")
    parser.add_argument("--collected-at", help="Data/hora ISO 8601; padrão: momento da importação.")
    args = parser.parse_args()

    config = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    source = json.loads(args.input.read_text(encoding="utf-8"))
    runs = source.get("runs")
    if not isinstance(runs, list) or not runs:
        raise ValueError("o arquivo precisa conter uma lista runs não vazia")
    normalized = [normalize_run(run, index + 1, set(config["aiPrompts"])) for index, run in enumerate(runs)]
    collected_at = args.collected_at or datetime.now(timezone.utc).isoformat()
    output = {
        "collectedAt": collected_at,
        "source": str(source.get("source", args.input.name)),
        "runs": normalized,
    }
    LATEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    LATEST_PATH.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Importadas {len(normalized)} respostas em {LATEST_PATH}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
