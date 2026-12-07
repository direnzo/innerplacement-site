#!/usr/bin/env python3
import json
import os
import sys
from datetime import date, timedelta
from typing import Any, Literal
from urllib.parse import quote

from google.auth.transport.requests import AuthorizedSession
from google.oauth2.credentials import Credentials
from mcp.server.fastmcp import FastMCP

WEBMASTERS_BASE_URL = "https://www.googleapis.com/webmasters/v3"
INSPECTION_BASE_URL = "https://searchconsole.googleapis.com/v1"
READONLY_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly"
DEFAULT_SITE = os.environ.get("GOOGLE_SEARCH_CONSOLE_SITE_URL", "https://innerplacement.com.br/")
CREDENTIALS_PATH = os.environ.get(
    "GOOGLE_APPLICATION_CREDENTIALS",
    os.path.expanduser("~/.config/innerplacement-mcp/google-gsc-adc.json"),
)

mcp = FastMCP("innerplacement-search-console-readonly")


def _credentials() -> Credentials:
    return Credentials.from_authorized_user_file(
        CREDENTIALS_PATH,
        scopes=[READONLY_SCOPE],
    )


def _session() -> AuthorizedSession:
    return AuthorizedSession(_credentials())


def _site_url(site_url: str | None) -> str:
    selected = site_url or DEFAULT_SITE
    if not selected:
        raise ValueError("site_url is required when GOOGLE_SEARCH_CONSOLE_SITE_URL is empty")
    return selected


def _request(method: str, url: str, **kwargs: Any) -> dict[str, Any]:
    try:
        response = _session().request(method, url, timeout=60, **kwargs)
        response.raise_for_status()
        return response.json() if response.content else {}
    except Exception as exc:
        message = str(exc)
        if CREDENTIALS_PATH in message:
            message = "Google OAuth credentials could not be used"
        raise RuntimeError(message) from exc


def _encoded_site(site_url: str) -> str:
    return quote(site_url, safe="")


def _default_dates() -> tuple[str, str]:
    end = date.today() - timedelta(days=3)
    start = end - timedelta(days=27)
    return start.isoformat(), end.isoformat()


def _analytics_query(
    site_url: str | None,
    start_date: str | None,
    end_date: str | None,
    dimensions: list[str],
    search_type: str,
    row_limit: int,
    start_row: int,
    data_state: str,
    filters: list[dict[str, str]] | None = None,
) -> dict[str, Any]:
    default_start, default_end = _default_dates()
    body: dict[str, Any] = {
        "startDate": start_date or default_start,
        "endDate": end_date or default_end,
        "dimensions": dimensions,
        "type": search_type,
        "rowLimit": max(1, min(row_limit, 25000)),
        "startRow": max(0, start_row),
        "dataState": data_state,
    }
    if filters:
        body["dimensionFilterGroups"] = [{"groupType": "and", "filters": filters}]
    site = _site_url(site_url)
    result = _request(
        "POST",
        f"{WEBMASTERS_BASE_URL}/sites/{_encoded_site(site)}/searchAnalytics/query",
        json=body,
    )
    return {
        "siteUrl": site,
        "startDate": body["startDate"],
        "endDate": body["endDate"],
        **result,
    }


@mcp.tool()
def list_sites() -> dict[str, Any]:
    """List Search Console properties visible to the authorized read-only account."""
    result = _request("GET", f"{WEBMASTERS_BASE_URL}/sites")
    return {"count": len(result.get("siteEntry", [])), **result}


@mcp.tool()
def get_site(site_url: str | None = None) -> dict[str, Any]:
    """Return one property's permission level without changing it."""
    site = _site_url(site_url)
    return _request("GET", f"{WEBMASTERS_BASE_URL}/sites/{_encoded_site(site)}")


@mcp.tool()
def query_search_analytics(
    site_url: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    dimensions: list[str] | None = None,
    search_type: Literal["web", "image", "video", "news", "googleNews", "discover", "webMultimodal"] = "web",
    row_limit: int = 1000,
    start_row: int = 0,
    data_state: Literal["final", "all", "hourly_all"] = "final",
    country: str | None = None,
    device: Literal["DESKTOP", "MOBILE", "TABLET"] | None = None,
    query_contains: str | None = None,
    page_equals: str | None = None,
) -> dict[str, Any]:
    """Query Search Analytics by query, page, date, country, device or search appearance."""
    filters: list[dict[str, str]] = []
    if country:
        filters.append({"dimension": "country", "operator": "equals", "expression": country})
    if device:
        filters.append({"dimension": "device", "operator": "equals", "expression": device})
    if query_contains:
        filters.append({"dimension": "query", "operator": "contains", "expression": query_contains})
    if page_equals:
        filters.append({"dimension": "page", "operator": "equals", "expression": page_equals})
    return _analytics_query(
        site_url,
        start_date,
        end_date,
        dimensions or ["query"],
        search_type,
        row_limit,
        start_row,
        data_state,
        filters,
    )


@mcp.tool()
def top_queries(
    site_url: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    limit: int = 25,
    page_equals: str | None = None,
    country: str | None = None,
    device: Literal["DESKTOP", "MOBILE", "TABLET"] | None = None,
) -> dict[str, Any]:
    """Return top queries by clicks for a 28-day or explicit date range."""
    filters: list[dict[str, str]] = []
    if page_equals:
        filters.append({"dimension": "page", "operator": "equals", "expression": page_equals})
    if country:
        filters.append({"dimension": "country", "operator": "equals", "expression": country})
    if device:
        filters.append({"dimension": "device", "operator": "equals", "expression": device})
    return _analytics_query(site_url, start_date, end_date, ["query"], "web", limit, 0, "final", filters)


@mcp.tool()
def top_pages(
    site_url: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    limit: int = 25,
    query_contains: str | None = None,
    country: str | None = None,
    device: Literal["DESKTOP", "MOBILE", "TABLET"] | None = None,
) -> dict[str, Any]:
    """Return top pages by clicks for a 28-day or explicit date range."""
    filters: list[dict[str, str]] = []
    if query_contains:
        filters.append({"dimension": "query", "operator": "contains", "expression": query_contains})
    if country:
        filters.append({"dimension": "country", "operator": "equals", "expression": country})
    if device:
        filters.append({"dimension": "device", "operator": "equals", "expression": device})
    return _analytics_query(site_url, start_date, end_date, ["page"], "web", limit, 0, "final", filters)


@mcp.tool()
def list_sitemaps(site_url: str | None = None) -> dict[str, Any]:
    """List submitted sitemaps and their processing status."""
    site = _site_url(site_url)
    return _request("GET", f"{WEBMASTERS_BASE_URL}/sites/{_encoded_site(site)}/sitemaps")


@mcp.tool()
def get_sitemap(feedpath: str, site_url: str | None = None) -> dict[str, Any]:
    """Return one submitted sitemap's status without changing it."""
    site = _site_url(site_url)
    return _request(
        "GET",
        f"{WEBMASTERS_BASE_URL}/sites/{_encoded_site(site)}/sitemaps/{quote(feedpath, safe='')}",
    )


@mcp.tool()
def inspect_url(url: str, site_url: str | None = None, language_code: str = "pt-BR") -> dict[str, Any]:
    """Inspect a URL's indexing and rich-result status without requesting indexing."""
    site = _site_url(site_url)
    return _request(
        "POST",
        f"{INSPECTION_BASE_URL}/urlInspection/index:inspect",
        json={"inspectionUrl": url, "siteUrl": site, "languageCode": language_code},
    )


def main() -> None:
    if "--check-auth" in sys.argv:
        result = list_sites()
        print(json.dumps({"ok": True, "siteCount": result["count"]}))
        return
    mcp.run(transport="stdio")


if __name__ == "__main__":
    main()
