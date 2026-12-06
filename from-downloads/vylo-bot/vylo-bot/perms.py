"""Rank / permission system.

Everything is decided from the roles a member already has. The bot only READS
roles. It never creates, edits, reorders or deletes roles.

Ranks (staff ladder):  0 Newcomer, 1 Member, 2 Support Team, 3 Moderator,
4 Head Moderator, 5 Administrator, 6 Co-Owner, 7 Owner, 8 Founder
Department managers:   Creator / Event / Esports Manager (their own commands only)
VYLO tiers (perks):    Lite < Studio < Private < Elite
"""
from dataclasses import dataclass
from typing import Iterable, Tuple

import discord
from discord import app_commands

from common import config, norm

LEVELS = {
    "support": 2, "moderator": 3, "head_moderator": 4, "administrator": 5,
    "co_owner": 6, "owner": 7, "founder": 8,
}
PRETTY = {
    0: "Newcomer", 1: "Member", 2: "Support Team", 3: "Moderator",
    4: "Head Moderator", 5: "Administrator", 6: "Co-Owner", 7: "Owner", 8: "Founder",
}
DEPT_PRETTY = {"creator": "Creator Manager", "event": "Event Manager", "esports": "Esports Manager"}
TIER_KEYS = ["lite", "studio", "private", "elite"]
TIER_PRETTY = ["VYLO Lite", "VYLO Studio", "VYLO Private", "VYLO Elite"]


class NotAllowed(app_commands.CheckFailure):
    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


# ------------------------------------------------------------ role matching
def _role_matches(role: discord.Role, entries: Iterable) -> bool:
    for entry in entries:
        if isinstance(entry, int):
            if role.id == entry:
                return True
        else:
            n = norm(entry)
            if n and norm(role.name) == n:
                return True
    return False


def member_has(member: discord.Member, entries: Iterable) -> bool:
    entries = list(entries)
    return any(_role_matches(r, entries) for r in member.roles if not r.is_default())


def staff_level(member: discord.Member) -> int:
    if member.id == member.guild.owner_id or member.id in config.get("founder_user_ids", []):
        return 8
    best = 1 if member_has(member, config.get("member_roles", [])) else 0
    for key, entries in config.get("staff_roles", {}).items():
        lvl = LEVELS.get(key)
        if lvl and member_has(member, entries):
            best = max(best, lvl)
    return best


def dept_set(member: discord.Member) -> set:
    return {
        key for key, entries in config.get("dept_roles", {}).items()
        if member_has(member, entries)
    }


def vylo_tier(member: discord.Member) -> int:
    best = 0
    tiers = config.get("tier_roles", {})
    for idx, key in enumerate(TIER_KEYS, start=1):
        if member_has(member, tiers.get(key, [])):
            best = idx
    return best


# ------------------------------------------------------------ command gates
@dataclass(frozen=True)
class Gate:
    level: int = 0                 # minimum staff-ladder rank
    dept: Tuple[str, ...] = ()     # OR: these department managers
    tier: int = 0                  # OR: this VYLO tier or higher
    cat: str = "General"           # category shown in /help

    def allows(self, member: discord.Member) -> bool:
        if staff_level(member) >= self.level:
            return True
        if self.dept and set(self.dept) & dept_set(member):
            return True
        if self.tier and vylo_tier(member) >= self.tier:
            return True
        return False

    def requirement_text(self) -> str:
        if self.level <= 0 and not self.dept and not self.tier:
            return "Everyone"
        parts = []
        if self.level > 0:
            parts.append(f"{PRETTY[self.level]} or higher")
        if self.dept:
            parts.append(" / ".join(DEPT_PRETTY[d] for d in self.dept))
        if self.tier:
            parts.append(f"{TIER_PRETTY[self.tier - 1]} or above")
        return "; or ".join(parts)


def gate(level: int = 0, dept: Tuple[str, ...] = (), tier: int = 0, cat: str = "General"):
    """Put directly under @app_commands.command(...)."""
    spec = Gate(level=level, dept=tuple(dept), tier=tier, cat=cat)

    def decorator(func):
        func.__gate__ = spec

        async def predicate(interaction: discord.Interaction) -> bool:
            if interaction.guild is None:
                raise NotAllowed("This command only works inside the server.")
            gid = config.get("guild_id", 0)
            if gid and interaction.guild.id != gid:
                raise NotAllowed("This bot isn't set up for this server.")
            member = interaction.user
            if not isinstance(member, discord.Member):
                member = interaction.guild.get_member(interaction.user.id)
            if member is None or not spec.allows(member):
                raise NotAllowed(f"You need **{spec.requirement_text()}** to use this command.")
            return True

        return app_commands.check(predicate)(func)

    return decorator


# ------------------------------------------------------------ moderation rules
def can_act_on(actor: discord.Member, target) -> Tuple[bool, str]:
    """Rank protection: nobody can act on an equal or higher rank; Founder is immune."""
    guild = actor.guild
    if target.id == actor.id:
        return False, "You can't use this on yourself."
    if guild.me is not None and target.id == guild.me.id:
        return False, "I can't do that to myself."
    if isinstance(target, discord.Member):
        if target.id == guild.owner_id:
            return False, "The server owner can't be moderated."
        t_level = staff_level(target)
        if t_level >= 8:
            return False, "Founders are protected from moderation."
        if t_level >= staff_level(actor):
            return False, "You can't act on someone with an equal or higher rank."
        if guild.me is not None and target.top_role >= guild.me.top_role:
            return False, ("My role isn't high enough to act on that member "
                           "(Discord only lets bots act on members below their own role).")
    return True, ""


def mute_cap_seconds(member: discord.Member) -> int:
    lvl = staff_level(member)
    caps = config.get("mute_caps_minutes", {})
    if lvl >= 4:
        minutes = caps.get("head_moderator", 40320)
    elif lvl == 3:
        minutes = caps.get("moderator", 10080)
    else:
        minutes = caps.get("support", 60)
    return min(int(minutes), 40320) * 60  # Discord's timeout limit is 28 days


# ------------------------------------------------------------ setup diagnostics
def iter_config_role_entries():
    """Yields (label, entry) for every role the config refers to."""
    for key, entries in config.get("staff_roles", {}).items():
        for e in entries:
            yield f"staff_roles.{key}", e
    for e in config.get("member_roles", []):
        yield "member_roles", e
    for key, entries in config.get("dept_roles", {}).items():
        for e in entries:
            yield f"dept_roles.{key}", e
    for key, entries in config.get("tier_roles", {}).items():
        for e in entries:
            yield f"tier_roles.{key}", e
    for key, name in config.get("ping_roles", {}).items():
        yield f"ping_roles.{key}", name
    yield "creator_role", config.get("creator_role", "Creator")
    for e in config.get("giveable_roles", []):
        yield "giveable_roles", e


def missing_config_roles(guild: discord.Guild):
    missing = []
    for label, entry in iter_config_role_entries():
        if isinstance(entry, int):
            found = guild.get_role(entry) is not None
        else:
            found = discord.utils.find(lambda r: norm(r.name) == norm(entry), guild.roles) is not None
        if not found:
            missing.append(f"`{entry}` ({label})")
    return missing
