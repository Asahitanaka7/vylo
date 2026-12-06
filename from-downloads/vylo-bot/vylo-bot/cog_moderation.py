"""Moderation commands. Member-level actions only: warn, timeout, kick, ban,
delete messages, nicknames. No channel, role or server setting is ever edited.
"""
from datetime import timedelta
from typing import Optional

import discord
from discord import app_commands
from discord.ext import commands, tasks

from common import (config, db, make_embed, parse_duration, fmt_duration, now_ts, clip, send_log)
from perms import gate, can_act_on, mute_cap_seconds

ACTION_EMOJI = {
    "warn": "⚠️", "mute": "🔇", "unmute": "🔊", "kick": "👢", "ban": "🔨",
    "tempban": "⏳", "softban": "🧹", "unban": "♻️", "note": "📝", "clearwarns": "🧽",
}
NO_REASON = "No reason provided"


def action_embed(action: str, user_id: int, mod: discord.abc.User, reason: str, case_id: int,
                 duration: Optional[int] = None) -> discord.Embed:
    e = make_embed(f"{ACTION_EMOJI.get(action, '🔧')} {action.title()} • Case #{case_id}", color=0xE67E22)
    e.add_field(name="User", value=f"<@{user_id}> (`{user_id}`)")
    e.add_field(name="Moderator", value=mod.mention)
    if duration:
        e.add_field(name="Duration", value=fmt_duration(duration))
    e.add_field(name="Reason", value=clip(reason, 1000), inline=False)
    return e


async def try_dm(user, guild: discord.Guild, action: str, reason: str, duration: Optional[int] = None) -> bool:
    e = make_embed(f"You received a {action} in {guild.name}", color=0xE67E22)
    e.add_field(name="Reason", value=clip(reason, 1000), inline=False)
    if duration:
        e.add_field(name="Duration", value=fmt_duration(duration))
    try:
        await user.send(embed=e)
        return True
    except (discord.Forbidden, discord.HTTPException):
        return False


def audit(interaction: discord.Interaction, reason: str) -> str:
    return clip(f"{interaction.user} ({interaction.user.id}): {reason}", 500)


class Moderation(commands.Cog, name="Moderation"):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    async def cog_load(self):
        self.timer_loop.start()

    async def cog_unload(self):
        self.timer_loop.cancel()

    async def _deny(self, interaction: discord.Interaction, text: str):
        await interaction.response.send_message(text, ephemeral=True)

    # ------------------------------------------------------------ warnings & notes
    @app_commands.command(name="warn", description="Warn a member.")
    @app_commands.describe(member="Member to warn", reason="Reason")
    @gate(level=2, cat="Moderation")
    async def warn(self, interaction: discord.Interaction, member: discord.Member,
                   reason: app_commands.Range[str, 1, 500]):
        ok, msg = can_act_on(interaction.user, member)
        if not ok:
            return await self._deny(interaction, msg)
        await interaction.response.defer()
        guild = interaction.guild
        case_id = db.add_case(guild.id, member.id, interaction.user.id, "warn", reason)
        active = db.one("SELECT COUNT(*) AS c FROM cases WHERE guild_id=? AND user_id=? "
                        "AND action='warn' AND active=1", (guild.id, member.id))["c"]
        dmed = await try_dm(member, guild, "warning", reason)
        e = action_embed("warn", member.id, interaction.user, reason, case_id)
        e.add_field(name="Active warnings", value=str(active))
        threshold = int(config.get("warn_auto_mute.threshold", 3))
        minutes = int(config.get("warn_auto_mute.minutes", 60))
        if threshold and active % threshold == 0:
            try:
                await member.timeout(timedelta(minutes=minutes), reason=f"Auto-mute: {active} warnings")
                db.add_case(guild.id, member.id, self.bot.user.id, "mute",
                            f"Auto-mute after {active} warnings", minutes * 60)
                e.add_field(name="Auto-mute", value=f"{active} warnings → muted for {minutes} min", inline=False)
            except discord.HTTPException:
                e.add_field(name="Auto-mute", value="Tried to mute but I'm missing the permission.", inline=False)
        if not dmed:
            e.set_footer(text="Couldn't DM the user.")
        await interaction.followup.send(embed=e)
        await send_log(guild, e)

    @app_commands.command(name="warnings", description="See a member's active warnings.")
    @app_commands.describe(member="Member to check")
    @gate(level=2, cat="Moderation")
    async def warnings(self, interaction: discord.Interaction, member: discord.Member):
        rows = db.query("SELECT * FROM cases WHERE guild_id=? AND user_id=? AND action='warn' AND active=1 "
                        "ORDER BY id DESC LIMIT 10", (interaction.guild.id, member.id))
        if not rows:
            return await interaction.response.send_message(f"{member.mention} has no active warnings.", ephemeral=True)
        lines = [f"`#{r['id']}` <t:{r['created_at']}:R> by <@{r['mod_id']}>\n└ {clip(r['reason'], 150)}" for r in rows]
        await interaction.response.send_message(
            embed=make_embed(f"Warnings for {member.display_name} ({len(rows)})", "\n".join(lines)), ephemeral=True)

    @app_commands.command(name="note", description="Add a private staff note about a member.")
    @app_commands.describe(member="Member", text="The note")
    @gate(level=2, cat="Moderation")
    async def note(self, interaction: discord.Interaction, member: discord.Member,
                   text: app_commands.Range[str, 1, 500]):
        case_id = db.add_case(interaction.guild.id, member.id, interaction.user.id, "note", text)
        await interaction.response.send_message(f"📝 Note saved as case `#{case_id}`.", ephemeral=True)

    @app_commands.command(name="notes", description="Read staff notes about a member.")
    @app_commands.describe(member="Member")
    @gate(level=2, cat="Moderation")
    async def notes(self, interaction: discord.Interaction, member: discord.Member):
        rows = db.query("SELECT * FROM cases WHERE guild_id=? AND user_id=? AND action='note' "
                        "ORDER BY id DESC LIMIT 10", (interaction.guild.id, member.id))
        if not rows:
            return await interaction.response.send_message("No notes for that member.", ephemeral=True)
        lines = [f"`#{r['id']}` <t:{r['created_at']}:R> by <@{r['mod_id']}>\n└ {clip(r['reason'], 200)}" for r in rows]
        await interaction.response.send_message(
            embed=make_embed(f"Notes for {member.display_name}", "\n".join(lines)), ephemeral=True)

    @app_commands.command(name="clearwarns", description="Clear all active warnings of a member.")
    @app_commands.describe(member="Member")
    @gate(level=4, cat="Moderation")
    async def clearwarns(self, interaction: discord.Interaction, member: discord.Member):
        db.execute("UPDATE cases SET active=0 WHERE guild_id=? AND user_id=? AND action='warn' AND active=1",
                   (interaction.guild.id, member.id))
        case_id = db.add_case(interaction.guild.id, member.id, interaction.user.id, "clearwarns", "Warnings cleared")
        e = action_embed("clearwarns", member.id, interaction.user, "Warnings cleared", case_id)
        await interaction.response.send_message(embed=e)
        await send_log(interaction.guild, e)

    # ------------------------------------------------------------ mute / unmute
    @app_commands.command(name="mute", description="Timeout a member (cannot talk or join voice).")
    @app_commands.describe(member="Member", duration="e.g. 10m, 2h, 1d", reason="Reason")
    @gate(level=2, cat="Moderation")
    async def mute(self, interaction: discord.Interaction, member: discord.Member, duration: str,
                   reason: app_commands.Range[str, 1, 500] = NO_REASON):
        ok, msg = can_act_on(interaction.user, member)
        if not ok:
            return await self._deny(interaction, msg)
        seconds = parse_duration(duration)
        if not seconds:
            return await self._deny(interaction, "Use a duration like `10m`, `2h` or `1d`.")
        cap = mute_cap_seconds(interaction.user)
        if seconds > cap:
            return await self._deny(interaction, f"Your rank can mute for up to **{fmt_duration(cap)}**.")
        await interaction.response.defer()
        await member.timeout(timedelta(seconds=seconds), reason=audit(interaction, reason))
        case_id = db.add_case(interaction.guild.id, member.id, interaction.user.id, "mute", reason, seconds)
        await try_dm(member, interaction.guild, "mute", reason, seconds)
        e = action_embed("mute", member.id, interaction.user, reason, case_id, seconds)
        await interaction.followup.send(embed=e)
        await send_log(interaction.guild, e)

    @app_commands.command(name="unmute", description="Remove a member's timeout.")
    @app_commands.describe(member="Member", reason="Reason")
    @gate(level=2, cat="Moderation")
    async def unmute(self, interaction: discord.Interaction, member: discord.Member,
                     reason: app_commands.Range[str, 1, 500] = NO_REASON):
        if not member.is_timed_out():
            return await self._deny(interaction, "That member isn't muted.")
        await interaction.response.defer()
        await member.timeout(None, reason=audit(interaction, reason))
        case_id = db.add_case(interaction.guild.id, member.id, interaction.user.id, "unmute", reason)
        e = action_embed("unmute", member.id, interaction.user, reason, case_id)
        await interaction.followup.send(embed=e)
        await send_log(interaction.guild, e)

    # ------------------------------------------------------------ kick / bans
    @app_commands.command(name="kick", description="Kick a member from the server.")
    @app_commands.describe(member="Member", reason="Reason")
    @gate(level=3, cat="Moderation")
    async def kick(self, interaction: discord.Interaction, member: discord.Member,
                   reason: app_commands.Range[str, 1, 500] = NO_REASON):
        ok, msg = can_act_on(interaction.user, member)
        if not ok:
            return await self._deny(interaction, msg)
        await interaction.response.defer()
        await try_dm(member, interaction.guild, "kick", reason)
        await member.kick(reason=audit(interaction, reason))
        case_id = db.add_case(interaction.guild.id, member.id, interaction.user.id, "kick", reason)
        e = action_embed("kick", member.id, interaction.user, reason, case_id)
        await interaction.followup.send(embed=e)
        await send_log(interaction.guild, e)

    @app_commands.command(name="ban", description="Ban a user.")
    @app_commands.describe(user="User to ban", reason="Reason",
                           delete_days="Delete their messages from the last N days (0-7)")
    @gate(level=4, cat="Moderation")
    async def ban(self, interaction: discord.Interaction, user: discord.User,
                  reason: app_commands.Range[str, 1, 500] = NO_REASON,
                  delete_days: app_commands.Range[int, 0, 7] = 0):
        target = interaction.guild.get_member(user.id) or user
        ok, msg = can_act_on(interaction.user, target)
        if not ok:
            return await self._deny(interaction, msg)
        await interaction.response.defer()
        await try_dm(user, interaction.guild, "ban", reason)
        await interaction.guild.ban(user, reason=audit(interaction, reason),
                                    delete_message_seconds=delete_days * 86400)
        case_id = db.add_case(interaction.guild.id, user.id, interaction.user.id, "ban", reason)
        e = action_embed("ban", user.id, interaction.user, reason, case_id)
        await interaction.followup.send(embed=e)
        await send_log(interaction.guild, e)

    @app_commands.command(name="unban", description="Unban a user by their ID.")
    @app_commands.describe(user_id="The user's ID", reason="Reason")
    @gate(level=4, cat="Moderation")
    async def unban(self, interaction: discord.Interaction, user_id: str,
                    reason: app_commands.Range[str, 1, 500] = NO_REASON):
        if not user_id.strip().isdigit():
            return await self._deny(interaction, "Give me the numeric user ID.")
        uid = int(user_id.strip())
        await interaction.response.defer()
        try:
            await interaction.guild.unban(discord.Object(id=uid), reason=audit(interaction, reason))
        except discord.NotFound:
            return await interaction.followup.send("That user isn't banned.", ephemeral=True)
        db.execute("DELETE FROM timers WHERE kind='unban' AND guild_id=? AND user_id=?", (interaction.guild.id, uid))
        case_id = db.add_case(interaction.guild.id, uid, interaction.user.id, "unban", reason)
        e = action_embed("unban", uid, interaction.user, reason, case_id)
        await interaction.followup.send(embed=e)
        await send_log(interaction.guild, e)

    @app_commands.command(name="tempban", description="Ban a user for a limited time.")
    @app_commands.describe(user="User to ban", duration="e.g. 1d, 7d, 2w", reason="Reason")
    @gate(level=4, cat="Moderation")
    async def tempban(self, interaction: discord.Interaction, user: discord.User, duration: str,
                      reason: app_commands.Range[str, 1, 500] = NO_REASON):
        target = interaction.guild.get_member(user.id) or user
        ok, msg = can_act_on(interaction.user, target)
        if not ok:
            return await self._deny(interaction, msg)
        seconds = parse_duration(duration)
        if not seconds or seconds < 60 or seconds > 365 * 86400:
            return await self._deny(interaction, "Use a duration between `1m` and `365d`, like `7d`.")
        await interaction.response.defer()
        await try_dm(user, interaction.guild, "temporary ban", reason, seconds)
        await interaction.guild.ban(user, reason=audit(interaction, f"[tempban {fmt_duration(seconds)}] {reason}"))
        db.execute("INSERT INTO timers (kind, guild_id, user_id, due_at) VALUES ('unban', ?, ?, ?)",
                   (interaction.guild.id, user.id, now_ts() + seconds))
        case_id = db.add_case(interaction.guild.id, user.id, interaction.user.id, "tempban", reason, seconds)
        e = action_embed("tempban", user.id, interaction.user, reason, case_id, seconds)
        await interaction.followup.send(embed=e)
        await send_log(interaction.guild, e)

    @app_commands.command(name="softban", description="Ban then instantly unban to wipe a member's recent messages.")
    @app_commands.describe(member="Member", reason="Reason")
    @gate(level=4, cat="Moderation")
    async def softban(self, interaction: discord.Interaction, member: discord.Member,
                      reason: app_commands.Range[str, 1, 500] = NO_REASON):
        ok, msg = can_act_on(interaction.user, member)
        if not ok:
            return await self._deny(interaction, msg)
        await interaction.response.defer()
        await try_dm(member, interaction.guild, "softban (you can rejoin)", reason)
        await interaction.guild.ban(member, reason=audit(interaction, f"[softban] {reason}"),
                                    delete_message_seconds=86400)
        await interaction.guild.unban(member, reason="Softban: instant unban")
        case_id = db.add_case(interaction.guild.id, member.id, interaction.user.id, "softban", reason)
        e = action_embed("softban", member.id, interaction.user, reason, case_id)
        await interaction.followup.send(embed=e)
        await send_log(interaction.guild, e)

    # ------------------------------------------------------------ messages / nicknames
    @app_commands.command(name="clear", description="Delete recent messages in this channel.")
    @app_commands.describe(amount="How many messages to check (1-100)", member="Only delete this member's messages")
    @gate(level=3, cat="Moderation")
    async def clear(self, interaction: discord.Interaction, amount: app_commands.Range[int, 1, 100],
                    member: Optional[discord.Member] = None):
        channel = interaction.channel
        if not hasattr(channel, "purge"):
            return await self._deny(interaction, "I can't delete messages in this kind of channel.")
        await interaction.response.defer(ephemeral=True)
        check = (lambda m: m.author.id == member.id) if member else None
        deleted = await channel.purge(limit=amount, check=check, reason=audit(interaction, "clear"))
        await interaction.followup.send(f"🧹 Deleted **{len(deleted)}** message(s).", ephemeral=True)
        e = make_embed("🧹 Messages cleared",
                       f"{interaction.user.mention} deleted {len(deleted)} message(s) in <#{channel.id}>"
                       + (f" from {member.mention}" if member else "") + ".", color=0xE67E22)
        await send_log(interaction.guild, e)

    @app_commands.command(name="nick", description="Change or reset a member's nickname.")
    @app_commands.describe(member="Member", nickname="New nickname (leave empty to reset)")
    @gate(level=3, cat="Moderation")
    async def nick(self, interaction: discord.Interaction, member: discord.Member,
                   nickname: Optional[app_commands.Range[str, 1, 32]] = None):
        ok, msg = can_act_on(interaction.user, member)
        if not ok:
            return await self._deny(interaction, msg)
        await interaction.response.defer(ephemeral=True)
        await member.edit(nick=nickname, reason=audit(interaction, "nickname change"))
        await interaction.followup.send(
            f"✅ Nickname {'set to **' + nickname + '**' if nickname else 'reset'} for {member.mention}.", ephemeral=True)

    # ------------------------------------------------------------ history
    @app_commands.command(name="modlogs", description="Full moderation history of a user.")
    @app_commands.describe(user="User to look up")
    @gate(level=3, cat="Moderation")
    async def modlogs(self, interaction: discord.Interaction, user: discord.User):
        rows = db.query("SELECT * FROM cases WHERE guild_id=? AND user_id=? ORDER BY id DESC LIMIT 15",
                        (interaction.guild.id, user.id))
        if not rows:
            return await interaction.response.send_message("Clean record - no cases found.", ephemeral=True)
        warns = db.one("SELECT COUNT(*) AS c FROM cases WHERE guild_id=? AND user_id=? AND action='warn' AND active=1",
                       (interaction.guild.id, user.id))["c"]
        lines = [f"`#{r['id']}` {ACTION_EMOJI.get(r['action'], '🔧')} **{r['action'].upper()}** • "
                 f"<t:{r['created_at']}:R> • <@{r['mod_id']}>\n└ {clip(r['reason'] or '-', 100)}" for r in rows]
        e = make_embed(f"Mod logs: {user}", "\n".join(lines))
        e.set_footer(text=f"Active warnings: {warns} • showing latest {len(rows)}")
        await interaction.response.send_message(embed=e, ephemeral=True)

    @app_commands.command(name="case", description="Look up one moderation case by its number.")
    @app_commands.describe(case_id="The case number")
    @gate(level=3, cat="Moderation")
    async def case(self, interaction: discord.Interaction, case_id: int):
        r = db.one("SELECT * FROM cases WHERE id=? AND guild_id=?", (case_id, interaction.guild.id))
        if r is None:
            return await interaction.response.send_message("No case with that number.", ephemeral=True)
        e = make_embed(f"{ACTION_EMOJI.get(r['action'], '🔧')} Case #{r['id']} - {r['action'].title()}")
        e.add_field(name="User", value=f"<@{r['user_id']}> (`{r['user_id']}`)")
        e.add_field(name="Moderator", value=f"<@{r['mod_id']}>")
        e.add_field(name="When", value=f"<t:{r['created_at']}:F>")
        if r["duration"]:
            e.add_field(name="Duration", value=fmt_duration(r["duration"]))
        e.add_field(name="Reason", value=clip(r["reason"] or "-", 1000), inline=False)
        await interaction.response.send_message(embed=e, ephemeral=True)

    # ------------------------------------------------------------ tempban expiry
    @tasks.loop(seconds=30)
    async def timer_loop(self):
        rows = db.query("SELECT * FROM timers WHERE kind='unban' AND due_at <= ?", (now_ts(),))
        for r in rows:
            db.execute("DELETE FROM timers WHERE id=?", (r["id"],))
            guild = self.bot.get_guild(r["guild_id"])
            if guild is None:
                continue
            try:
                await guild.unban(discord.Object(id=r["user_id"]), reason="Tempban expired")
            except (discord.NotFound, discord.Forbidden, discord.HTTPException):
                continue
            case_id = db.add_case(guild.id, r["user_id"], self.bot.user.id, "unban", "Tempban expired")
            await send_log(guild, action_embed("unban", r["user_id"], self.bot.user, "Tempban expired", case_id))

    @timer_loop.before_loop
    async def _before_timer(self):
        await self.bot.wait_until_ready()


async def setup(bot: commands.Bot):
    await bot.add_cog(Moderation(bot))
