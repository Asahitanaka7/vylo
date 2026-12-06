"""Shared helpers: config, database, embeds, bot-side settings.

SAFETY NOTE: nothing in this bot creates, edits or deletes channels, roles,
permission overwrites or server settings. Channel choices made with
/setchannel are stored in the bot's own database (vylo_bot.db), not in Discord.
"""
import json
import re
import time
from pathlib import Path
from typing import Optional

import discord

from db import Database

BASE_DIR = Path(__file__).resolve().parent
BRAND_COLOR = 0x9B5CFF


class Config:
    """Reads config.json. reload() keeps the old data if the new file is broken."""

    def __init__(self, path: Path):
        self.path = path
        self.data: dict = {}
        self.reload()

    def reload(self) -> None:
        with open(self.path, "r", encoding="utf-8") as f:
            data = json.load(f)
        self.data = data

    def get(self, key: str, default=None):
        cur = self.data
        for part in key.split("."):
            if isinstance(cur, dict) and part in cur:
                cur = cur[part]
            else:
                return default
        return cur


config = Config(BASE_DIR / "config.json")
db = Database(BASE_DIR / "vylo_bot.db")


# ----------------------------------------------------------------- text utils
def norm(text: str) -> str:
    """'👑 Co-Owner' -> 'coowner' so role names match regardless of emoji/spacing."""
    return re.sub(r"[^a-z0-9]+", "", str(text).lower())


def clip(text: Optional[str], limit: int) -> str:
    text = text or ""
    return text if len(text) <= limit else text[: limit - 1] + "…"


def make_embed(title: Optional[str] = None, description: Optional[str] = None,
               color: int = BRAND_COLOR) -> discord.Embed:
    return discord.Embed(
        title=clip(title, 256) if title else None,
        description=clip(description, 4096) if description else None,
        color=color,
    )


def now_ts() -> int:
    return int(time.time())


# ----------------------------------------------------------------- durations
_UNITS = {"s": 1, "m": 60, "h": 3600, "d": 86400, "w": 604800}
_DUR = re.compile(r"(\d+)\s*([smhdw])", re.I)


def parse_duration(text: str) -> Optional[int]:
    """'10m' / '2h' / '1d 3h' -> seconds. A bare number means minutes."""
    text = (text or "").strip().lower()
    if not text:
        return None
    if text.isdigit():
        return int(text) * 60
    matches = _DUR.findall(text)
    if not matches:
        return None
    if re.sub(r"\s+", "", text) != "".join(f"{n}{u.lower()}" for n, u in matches):
        return None
    total = sum(int(n) * _UNITS[u.lower()] for n, u in matches)
    return total if total > 0 else None


def fmt_duration(seconds: int) -> str:
    seconds = int(seconds)
    parts = []
    for name, size in (("d", 86400), ("h", 3600), ("m", 60), ("s", 1)):
        if seconds >= size:
            parts.append(f"{seconds // size}{name}")
            seconds %= size
    return " ".join(parts) or "0s"


# ----------------------------------------------------------------- cooldowns
_cooldowns: dict = {}


def check_cooldown(user_id: int, key: str, seconds: float) -> float:
    """Returns 0 if allowed (and starts the cooldown), else seconds remaining."""
    now = time.monotonic()
    last = _cooldowns.get((user_id, key), 0.0)
    if now - last < seconds:
        return seconds - (now - last)
    _cooldowns[(user_id, key)] = now
    return 0.0


# ----------------------------------------------------------------- settings
def get_setting(key: str, default=None):
    row = db.one("SELECT value FROM kv WHERE key = ?", (key,))
    return row["value"] if row else default


def set_setting(key: str, value) -> None:
    db.execute(
        "INSERT INTO kv (key, value) VALUES (?, ?) "
        "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        (key, str(value)),
    )


def get_channel(guild: discord.Guild, key: str):
    """Channel previously chosen with /setchannel (or None)."""
    cid = get_setting(f"channel:{key}")
    if not cid:
        return None
    ch = guild.get_channel(int(cid))
    return ch if isinstance(ch, (discord.TextChannel, discord.Thread)) else None


async def post_channel(guild: discord.Guild, key: str, **kwargs):
    """Send a message to a configured channel. Returns (message, error_text)."""
    ch = get_channel(guild, key)
    if ch is None:
        return None, f"The **{key}** channel isn't set yet. An admin can set it with `/setchannel`."
    try:
        return await ch.send(**kwargs), None
    except discord.Forbidden:
        return None, (f"I can't post in {ch.mention}. Please give me View Channel, "
                      f"Send Messages and Embed Links there.")
    except discord.HTTPException as exc:
        return None, f"Couldn't post the message: {exc}"


async def send_log(guild: discord.Guild, embed: discord.Embed) -> None:
    ch = get_channel(guild, "logs")
    if ch is None:
        return
    try:
        await ch.send(embed=embed)
    except discord.HTTPException:
        pass


def find_ping_role(guild: discord.Guild, key: str) -> Optional[discord.Role]:
    name = config.get(f"ping_roles.{key}")
    if not name:
        return None
    return discord.utils.find(lambda r: norm(r.name) == norm(name), guild.roles)
