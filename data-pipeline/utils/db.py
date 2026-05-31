"""Supabase client + bulk upsert helpers for pipeline jobs."""

from __future__ import annotations

import os
from typing import Any, Iterable

from dotenv import load_dotenv
from supabase import Client, create_client

load_dotenv()


def get_client() -> Client:
    """Service-role Supabase client. Requires SUPABASE_URL + SUPABASE_SERVICE_KEY."""
    url = os.environ.get("SUPABASE_URL")
    key = os.environ.get("SUPABASE_SERVICE_KEY")
    if not url or not key:
        raise RuntimeError(
            "SUPABASE_URL and SUPABASE_SERVICE_KEY must be set "
            "(see .env.example / GitHub Actions secrets)."
        )
    return create_client(url, key)


def chunked(rows: list[dict[str, Any]], size: int = 500) -> Iterable[list[dict[str, Any]]]:
    for i in range(0, len(rows), size):
        yield rows[i : i + size]


def upsert(
    client: Client,
    table: str,
    rows: list[dict[str, Any]],
    on_conflict: str,
    chunk_size: int = 500,
) -> int:
    """Upsert rows in chunks; returns the number of rows submitted."""
    total = 0
    for batch in chunked(rows, chunk_size):
        if not batch:
            continue
        client.table(table).upsert(batch, on_conflict=on_conflict).execute()
        total += len(batch)
    return total


def load_scheme_code_map(client: Client) -> dict[str, str]:
    """Map scheme_code -> scheme id for foreign-key resolution.

    Paginates because Supabase caps a single select at 1000 rows.
    """
    mapping: dict[str, str] = {}
    page = 0
    page_size = 1000
    while True:
        start = page * page_size
        resp = (
            client.table("schemes")
            .select("id, scheme_code")
            .range(start, start + page_size - 1)
            .execute()
        )
        data = resp.data or []
        for row in data:
            mapping[str(row["scheme_code"])] = row["id"]
        if len(data) < page_size:
            break
        page += 1
    return mapping
