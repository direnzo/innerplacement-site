#!/usr/bin/env python3
import argparse
import json
import os
import re
import sys
from datetime import date, timedelta
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
CONFIG_PATH = ROOT / "tools/geo/config.json"
OUTPUT_DIR = ROOT / "innerplacement.com.br-audit/weekly"
AI_RESULTS_PATH = ROOT / "tools/geo/ai-results/latest.json"
GSC_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly"
GA_SCOPE = "https://www.googleapis.com/auth/analytics.readonly"
GSC_BASE = "https://www.googleapis.com/webmasters/v3"
GA_BASE = "https://analyticsdata.googleapis.com/v1beta"


def load_config() -> dict[str, Any]:
    return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))


def date_ranges(config: dict[str, Any]) -> tuple[tuple[str, str], tuple[str, str]]:
    delay = int(config.get("dataDelayDays", 3))
    days = int(config.get("dateWindowDays", 28))
    current_end = date.today() - timedelta(days=delay)
    current_start = current_end - timedelta(days=days - 1)
    previous_end = current_start - timedelta(days=1)
    previous_start = previous_end - timedelta(days=days - 1)
    return (current_start.isoformat(), current_end.isoformat()), (previous_start.isoformat(), previous_end.isoformat())


def google_session(credentials_path: Path, scope: str):
    try:
        from google.auth.transport.requests import AuthorizedSession
        from google.oauth2.credentials import Credentials
    except ImportError as exc:
        raise RuntimeError("google-auth não está disponível no Python selecionado") from exc
    credentials = Credentials.from_authorized_user_file(str(credentials_path), scopes=[scope])
    return AuthorizedSession(credentials)


def gsc_request(config: dict[str, Any], start: str, end: str) -> dict[str, Any]:
    credentials_path = Path(os.environ.get(
        "GOOGLE_GSC_APPLICATION_CREDENTIALS",
        str(Path.home() / ".config/innerplacement-mcp/google-gsc-adc.json"),
    ))
    session = google_session(credentials_path, GSC_SCOPE)
    site = quote(config["searchConsoleSite"], safe="")
    body = {
        "startDate": start,
        "endDate": end,
        "dimensions": ["query", "page"],
        "type": "web",
        "rowLimit": 25000,
        "dataState": "final",
    }
    response = session.post(
        f"{GSC_BASE}/sites/{site}/searchAnalytics/query",
        json=body,
        timeout=90,
    )
    response.raise_for_status()
    return response.json()


def parse_gsc(payload: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        {
            "query": row["keys"][0],
            "page": row["keys"][1],
            "clicks": float(row.get("clicks", 0)),
            "impressions": float(row.get("impressions", 0)),
            "ctr": float(row.get("ctr", 0)),
            "position": float(row.get("position", 0)),
        }
        for row in payload.get("rows", [])
    ]


def ga_request(config: dict[str, Any], ranges: tuple[tuple[str, str], tuple[str, str]]) -> dict[str, Any]:
    credentials_path = Path(os.environ.get(
        "GOOGLE_GA_APPLICATION_CREDENTIALS",
        str(Path.home() / ".config/innerplacement-mcp/google-adc.json"),
    ))
    session = google_session(credentials_path, GA_SCOPE)
    body = {
        "dateRanges": [
            {"name": "previous", "startDate": ranges[1][0], "endDate": ranges[1][1]},
            {"name": "current", "startDate": ranges[0][0], "endDate": ranges[0][1]},
        ],
        "dimensions": [{"name": "pagePath"}],
        "metrics": [
            {"name": "sessions"},
            {"name": "engagedSessions"},
            {"name": "totalUsers"},
        ],
        "limit": 10000,
        "orderBys": [{"metric": {"metricName": "sessions"}, "desc": True}],
    }
    response = session.post(
        f"{GA_BASE}/{config['analyticsProperty']}:runReport",
        json=body,
        timeout=90,
    )
    response.raise_for_status()
    return response.json()


def parse_ga(payload: dict[str, Any]) -> list[dict[str, Any]]:
    names = [header["name"] for header in payload.get("metricHeaders", [])]
    metric_count = len(names)
    rows: list[dict[str, Any]] = []
    for row in payload.get("rows", []):
        page = row["dimensionValues"][0]["value"]
        values = row.get("metricValues", [])
        previous = [float(value["value"] or 0) for value in values[:metric_count]]
        current = [float(value["value"] or 0) for value in values[metric_count:metric_count * 2]] or previous
        parsed = {
            name: current[index]
            for index, name in enumerate(names)
        }
        parsed["previousSessions"] = previous[names.index("sessions")] if "sessions" in names else 0
        parsed["sessionDelta"] = parsed.get("sessions", 0) - parsed["previousSessions"]
        rows.append({"page": page, **parsed})
    return rows


def ga_conversions(config: dict[str, Any], current: tuple[str, str]) -> list[dict[str, Any]]:
    credentials_path = Path(os.environ.get(
        "GOOGLE_GA_APPLICATION_CREDENTIALS",
        str(Path.home() / ".config/innerplacement-mcp/google-adc.json"),
    ))
    session = google_session(credentials_path, GA_SCOPE)
    body = {
        "dateRanges": [{"startDate": current[0], "endDate": current[1]}],
        "dimensions": [{"name": "pagePath"}, {"name": "eventName"}],
        "metrics": [{"name": "eventCount"}],
        "dimensionFilter": {
            "filter": {
                "fieldName": "eventName",
                "inListFilter": {"values": ["generate_lead", "contact_whatsapp"]},
            }
        },
        "limit": 10000,
    }
    response = session.post(
        f"{GA_BASE}/{config['analyticsProperty']}:runReport",
        json=body,
        timeout=90,
    )
    response.raise_for_status()
    return [
        {
            "page": row["dimensionValues"][0]["value"],
            "event": row["dimensionValues"][1]["value"],
            "count": float(row["metricValues"][0]["value"] or 0),
        }
        for row in response.json().get("rows", [])
    ]


def check_url(url: str, path: str) -> dict[str, Any]:
    request = Request(url, headers={"User-Agent": "InnerPlacement-GEO-Audit/1.0"})
    try:
        with urlopen(request, timeout=30) as response:
            body = response.read().decode("utf-8", errors="replace")
            content_type = response.headers.get("Content-Type", "")
            status = response.status
    except HTTPError as exc:
        return {"path": path, "url": url, "status": exc.code, "ok": False, "error": str(exc)}
    except URLError as exc:
        return {"path": path, "url": url, "status": 0, "ok": False, "error": str(exc)}

    result: dict[str, Any] = {
        "path": path,
        "url": url,
        "status": status,
        "contentType": content_type,
        "ok": status == 200,
    }
    if "html" in content_type:
        canonical = re.search(r'<link rel="canonical" href="([^"]+)"', body)
        result["canonical"] = canonical.group(1) if canonical else None
        result["canonicalOk"] = result["canonical"] == url
        result["noindex"] = bool(re.search(r'<meta name="robots"[^>]*noindex', body, re.I))
        result["title"] = bool(re.search(r"<title>[^<]+</title>", body))
        result["description"] = bool(re.search(r'<meta name="description" content="[^"]+"', body))
        result["jsonLdBlocks"] = len(re.findall(r'type="application/ld\+json"', body))
        result["ok"] = result["ok"] and result["canonicalOk"] and not result["noindex"] and result["title"] and result["description"]
    return result


def technical_audit(config: dict[str, Any]) -> list[dict[str, Any]]:
    base = config["site"].rstrip("/")
    return [check_url(f"{base}{path}", path) for path in config["technicalChecks"]]


def load_ai_results() -> dict[str, Any] | None:
    if not AI_RESULTS_PATH.exists():
        return None
    return json.loads(AI_RESULTS_PATH.read_text(encoding="utf-8"))


def score_ai(config: dict[str, Any], results: dict[str, Any] | None) -> dict[str, Any] | None:
    if not results:
        return None
    aliases = config["brandAliases"]
    competitors = config["competitors"]
    runs = results.get("runs", [])
    prompt_total = len({run.get("prompt") for run in runs})
    present = 0
    citations = 0
    competitor_counts: dict[str, int] = {name: 0 for name in competitors}
    for run in runs:
        mentioned = run.get("mentionedBrands", [])
        text = " ".join([
            str(run.get("answer", "")),
            " ".join(str(item) for item in run.get("citedDomains", [])),
            " ".join(str(item) for item in mentioned),
        ])
        presence_text = " ".join(str(item) for item in mentioned) if mentioned else str(run.get("answer", ""))
        found = any(alias.casefold() in presence_text.casefold() for alias in aliases)
        present += int(found)
        if any("innerplacement.com.br" == str(domain).casefold().removeprefix("www.") for domain in run.get("citedDomains", [])):
            citations += 1
        for name in competitors:
            if name.casefold() in text.casefold():
                competitor_counts[name] += 1
    return {
        "runs": len(runs),
        "prompts": prompt_total,
        "presence": present,
        "presenceRate": present / len(runs) if runs else 0,
        "domainCitations": citations,
        "competitorCounts": sorted(competitor_counts.items(), key=lambda item: item[1], reverse=True),
    }


def trends(current: list[dict[str, Any]], previous: list[dict[str, Any]]) -> list[dict[str, Any]]:
    prior = {(row["query"], row["page"]): row for row in previous}
    output: list[dict[str, Any]] = []
    for row in current:
        old = prior.get((row["query"], row["page"]), {})
        output.append({
            **row,
            "clickDelta": row["clicks"] - float(old.get("clicks", 0)),
            "impressionDelta": row["impressions"] - float(old.get("impressions", 0)),
            "positionDelta": row["position"] - float(old.get("position", row["position"])),
        })
    return sorted(output, key=lambda row: row["impressions"], reverse=True)


def recommendations(config: dict[str, Any], technical: list[dict[str, Any]], gsc: list[dict[str, Any]], ga: list[dict[str, Any]], ai: dict[str, Any] | None) -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    failures = [item["path"] for item in technical if not item["ok"]]
    if failures:
        items.append({
            "priority": "P0",
            "title": "Corrigir falhas técnicas em produção",
            "evidence": ", ".join(failures),
            "action": "Restaurar status 200, canonical, metadados e ausência de noindex antes de produzir novo conteúdo.",
        })

    thresholds = config["thresholds"]
    ignored_queries = {query.casefold() for query in config.get("ignoredOpportunityQueries", [])}
    opportunities = [
        row for row in gsc
        if row["query"].casefold() not in ignored_queries
        and row["impressions"] >= thresholds["minimumImpressions"]
        and thresholds["opportunityPositionMin"] <= row["position"] <= thresholds["opportunityPositionMax"]
    ]
    if opportunities:
        top = sorted(opportunities, key=lambda row: row["impressions"], reverse=True)[:5]
        items.append({
            "priority": "P1",
            "title": "Aproveitar consultas com demanda e posição entre 5 e 20",
            "evidence": "; ".join(f'{row["query"]} ({row["impressions"]:.0f} impressões, posição {row["position"]:.1f})' for row in top),
            "action": "Melhorar título, introdução, links internos, resposta direta e FAQ da página indicada para cada consulta.",
        })

    low_ctr = [
        row for row in gsc
        if row["query"].casefold() not in ignored_queries
        and row["impressions"] >= thresholds["minimumImpressions"]
        and row["ctr"] < thresholds["lowCtr"]
    ]
    if low_ctr:
        top = sorted(low_ctr, key=lambda row: row["impressions"], reverse=True)[:5]
        items.append({
            "priority": "P1",
            "title": "Reescrever snippets com CTR baixo",
            "evidence": "; ".join(f'{row["query"]} ({row["ctr"]:.1%})' for row in top),
            "action": "Ajustar title/description com a intenção exata da consulta, preservando o texto aprovado e sem promessas não comprovadas.",
        })

    legacy_paths = [
        row for row in gsc
        if row["impressions"] >= 5
        and row["page"].replace(config["site"], "") in {"/empresas/", "/endereços/sao-paulo/", "/profissionais/"}
    ]
    if legacy_paths:
        items.append({
            "priority": "P1",
            "title": "Consolidar URLs legadas ainda visíveis",
            "evidence": "; ".join(f'{row["page"].removeprefix(config["site"])} ({row["impressions"]:.0f} impressões)' for row in legacy_paths[:5]),
            "action": "Confirmar os 301 em produção, manter o destino canônico nas páginas novas e acompanhar a substituição no Search Console; não criar conteúdo duplicado.",
        })

    page_minimum = thresholds["landingPageSessionMinimum"]
    priority_sessions = [row for row in ga if row["page"] in config["priorityPages"] and row["sessions"] >= page_minimum]
    if priority_sessions:
        items.append({
            "priority": "P2",
            "title": "Revisar conversão das páginas comerciais com tráfego",
            "evidence": "; ".join(f'{row["page"]} ({row["sessions"]:.0f} sessões)' for row in priority_sessions[:5]),
            "action": "Comparar sessões, cliques no WhatsApp e formulários; testar somente clareza, ordem de prova e CTA, sem mudar o conteúdo aprovado de forma ampla.",
        })

    if ai:
        missing = ai["runs"] - ai["presence"]
        if missing:
            items.append({
                "priority": "P0" if ai["presenceRate"] == 0 else "P1",
                "title": "Aumentar presença nas respostas das IAs",
                "evidence": f'{ai["presence"]} de {ai["runs"]} execuções mencionaram a marca; {ai["domainCitations"]} citaram o domínio.',
                "action": "Produzir evidências verificáveis para as respostas onde a marca faltou: página dedicada, prova, FAQ, casos, perfis externos e links de terceiros.",
            })
    else:
        items.append({
            "priority": "P1",
            "title": "Coletar respostas reais das IAs",
            "evidence": "Nenhum arquivo tools/geo/ai-results/latest.json foi encontrado.",
            "action": "Executar os 12 prompts configurados nas IAs escolhidas e importar o resultado antes de priorizar conteúdo por hipótese.",
        })

    if not items:
        items.append({"priority": "P2", "title": "Manter cadência", "evidence": "Nenhum alerta relevante.", "action": "Continuar a coleta semanal e revisar tendências em 28 dias."})
    order = {"P0": 0, "P1": 1, "P2": 2}
    return sorted(items, key=lambda item: order[item["priority"]])


def format_number(value: float) -> str:
    return f"{value:,.0f}".replace(",", ".")


def render_report(snapshot: dict[str, Any]) -> str:
    config = snapshot["config"]
    tech = snapshot["technical"]
    gsc = snapshot["gsc"]
    ai = snapshot.get("ai")
    ga = snapshot.get("ga", [])
    lines = [
        "# Relatório semanal GEO: Inner Placement",
        "",
        f"Gerado em {snapshot['generatedAt']}.",
        "",
        f"Janela atual: {snapshot['ranges']['current'][0]} a {snapshot['ranges']['current'][1]}. Janela anterior equivalente: {snapshot['ranges']['previous'][0]} a {snapshot['ranges']['previous'][1]}.",
        "",
        "## Resumo Executivo",
        "",
        f"- URLs técnicas validadas: {sum(item['ok'] for item in tech)}/{len(tech)}.",
        f"- Pares consulta/página com dados no Search Console: {len(gsc)}.",
        f"- Sessões GA4 registradas nas páginas coletadas: {format_number(sum(row['sessions'] for row in ga))}.",
    ]
    if ai:
        lines.append(f"- Presença nas IAs: {ai['presence']}/{ai['runs']} ({ai['presenceRate']:.0%}); citações do domínio: {ai['domainCitations']}.")
    else:
        lines.append("- Presença nas IAs: não medida nesta rodada.")

    lines.extend(["", "## Recomendações Priorizadas", ""])
    for item in snapshot["recommendations"]:
        lines.extend([
            f"### {item['priority']} · {item['title']}",
            "",
            f"Evidência: {item['evidence']}",
            "",
            f"Ação: {item['action']}",
            "",
        ])

    lines.extend(["## Search Console", ""])
    top_clicks = sorted(gsc, key=lambda row: row["clicks"], reverse=True)[:10]
    if top_clicks:
        lines.extend(["| Consulta | Página | Cliques | Impressões | CTR | Posição |", "|---|---|---:|---:|---:|---:|"])
        for row in top_clicks:
            lines.append(f"| {row['query']} | {row['page'].removeprefix(config['site'])} | {format_number(row['clicks'])} | {format_number(row['impressions'])} | {row['ctr']:.1%} | {row['position']:.1f} |")
    else:
        lines.append("Sem linhas finalizadas disponíveis para o período.")

    lines.extend(["", "## Conversão GA4", ""])
    if snapshot.get("conversions"):
        lines.extend(["| Página | Evento | Quantidade |", "|---|---|---:|"])
        for row in snapshot["conversions"][:20]:
            lines.append(f"| {row['page']} | {row['event']} | {format_number(row['count'])} |")
    else:
        lines.append("Nenhum evento generate_lead/contact_whatsapp foi encontrado no período.")

    lines.extend(["", "## Auditoria Técnica", ""])
    lines.extend(["| URL | Status | Resultado |", "|---|---:|---|"])
    for item in tech:
        lines.append(f"| {item['path']} | {item['status']} | {'OK' if item['ok'] else item.get('error', 'Falha de metadados/canonical/noindex')} |")

    lines.extend(["", "## Perguntas Para Acompanhar Nas IAs", ""])
    for prompt in config["aiPrompts"]:
        lines.append(f"- {prompt}")

    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description="Gera o relatório semanal de SEO/GEO da Inner Placement.")
    parser.add_argument("--technical-only", action="store_true", help="Não consulta Google APIs; gera somente auditoria técnica.")
    parser.add_argument("--output", type=Path, help="Arquivo Markdown de saída.")
    args = parser.parse_args()

    config = load_config()
    current_range, previous_range = date_ranges(config)
    technical = technical_audit(config)
    gsc: list[dict[str, Any]] = []
    ga: list[dict[str, Any]] = []
    conversions: list[dict[str, Any]] = []
    warnings: list[str] = []

    if not args.technical_only:
        try:
            current_gsc = parse_gsc(gsc_request(config, *current_range))
            previous_gsc = parse_gsc(gsc_request(config, *previous_range))
            gsc = trends(current_gsc, previous_gsc)
        except Exception as exc:
            warnings.append(f"Search Console indisponível: {exc}")
        try:
            ga_payload = ga_request(config, (current_range, previous_range))
            ga = parse_ga(ga_payload)
            conversions = ga_conversions(config, current_range)
        except Exception as exc:
            warnings.append(f"GA4 indisponível: {exc}")

    ai = score_ai(config, load_ai_results())
    snapshot: dict[str, Any] = {
        "generatedAt": date.today().isoformat(),
        "ranges": {"current": current_range, "previous": previous_range},
        "config": config,
        "technical": technical,
        "gsc": gsc,
        "ga": ga,
        "conversions": conversions,
        "ai": ai,
        "warnings": warnings,
        "recommendations": recommendations(config, technical, gsc, ga, ai),
    }
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    report_path = args.output or OUTPUT_DIR / f"{date.today().isoformat()}.md"
    report_path.write_text(render_report(snapshot), encoding="utf-8")
    snapshot_path = report_path.with_suffix(".json")
    snapshot_path.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2), encoding="utf-8")
    print(report_path)
    for warning in warnings:
        print(f"AVISO: {warning}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
