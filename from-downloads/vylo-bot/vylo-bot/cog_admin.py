"""Admin / owner commands.

Role commands only add or remove WHITELISTED roles on MEMBERS. They never
edit the roles themselves, and never touch channels or server settings.
"""
from typing import Optional

import discord
from discord import app_commands
from discord.ext import commands

from common import (config, db, make_embed, clip, now_ts, find_ping_role, send_log,
                    set_setting, get_setting)
from perms import (gate, staff_level, member_has, dept_set, vylo_tier, PRETTY, DEPT_PRETTY,
                   TIER_PRETTY, missing_config_roles, _role_matches)

DANGEROUS_PERMS = (
    "administrator", "manage_guild", "manage_roles", "manage_channels", "manage_webhooks",
    "kick_members", "ban_members", "moderate_members", "manage_messages", "mention_everyone",
    "manage_nicknames", "view_audit_log",
)

CHANNEL_KEYS = [
    app_commands.Choice(name="Logs (mod actions)", value="logs"),
    app_commands.Choice(name="Suggestions", value="suggestions"),
    app_commands.Choice(name="Reports (staff only)", value="reports"),
    app_commands.Choice(name="Bug reports", value="bugs"),
    app_commands.Choice(name="Showcase", value="showcase"),
    app_commands.Choice(name="Updates", value="updates"),
]


def role_is_dangerous(role: discord.Role) -> bool:
    perms = role.permissions
    return any(getattr(perms, name) for name in DANGEROUS_PERMS)


def allowed_role_entries(actor: discord.Member) -> list:
    if staff_level(actor) >= 5:
        return list(config.get("giveable_roles", []))
    entries: list = []
    for dept in dept_set(actor):
        entries += config.get(f"dept_giveable.{dept}", [])
    return entries


class AnnounceModal(discord.ui.Modal, title="New announcement"):
    f_title = discord.ui.TextInput(label="Title", max_length=200)
    f_body = discord.ui.TextInput(label="Message", style=discord.TextStyle.paragraph, max_length=3500)

    def __init__(self, channel: discord.TextChannel, role: Optional[discord.Role]):
        super().__init__()
        self.channel = channel
        self.role = role

    async def on_submit(self, interaction: discord.Interaction):
        e = make_embed(self.f_title.value, self.f_body.value)
        e.set_footer(text=f"Announced by {interaction.user.display_name}")
        mentions = discord.AllowedMentions(roles=[self.role]) if self.role else discord.AllowedMentions.none()
        try:
            msg = await self.channel.send(content=self.role.mention if self.role else None,
                                          embed=e, allowed_mentions=mentions)
        except discord.Forbidden:
            return await interaction.response.send_message(
                f"I can't post in {self.channel.mention}. I need View Channel, Send Messages and Embed Links there.",
                ephemeral=True)
        await interaction.response.send_message(f"✅ Posted: {msg.jump_url}", ephemeral=True)
        await send_log(interaction.guild, make_embed(
            "📣 Announcement", f"{interaction.user.mention} posted in {self.channel.mention}: {msg.jump_url}"))


class Admin(commands.Cog, name="Admin"):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    # ------------------------------------------------------------ announce / setchannel
    @app_commands.command(name="announce", description="Post an announcement embed in a channel.")
    @app_commands.describe(channel="Where to post", ping="Optionally ping a notification role")
    @app_commands.choices(ping=[
        app_commands.Choice(name="News Ping", value="news"),
        app_commands.Choice(name="Event Ping", value="event"),
        app_commands.Choice(name="Giveaway Ping", value="giveaway"),
    ])
    @gate(level=5, cat="Admin")
    async def announce(self, interaction: discord.Interaction, channel: discord.TextChannel,
                       ping: Optional[app_commands.Choice[str]] = None):
        role = find_ping_role(interaction.guild, ping.value) if ping else None
        if ping and role is None:
            return await interaction.response.send_message(
                f"I couldn't find the **{ping.name}** role, so I didn't open the announcement.", ephemeral=True)
        await interaction.response.send_modal(AnnounceModal(channel, role))

    @app_commands.command(name="setchannel", description="Choose which channel the bot uses for a feature.")
    @app_commands.describe(feature="What the channel is for", channel="The channel")
    @app_commands.choices(feature=CHANNEL_KEYS)
    @gate(level=5, cat="Admin")
    async def setchannel(self, interaction: discord.Interaction, feature: app_commands.Choice[str],
                         channel: discord.TextChannel):
        me = interaction.guild.me
        perms = channel.permissions_for(me)
        set_setting(f"channel:{feature.value}", channel.id)  # stored in the bot's own database
        warn = ""
        if not (perms.view_channel and perms.send_messages and perms.embed_links):
            warn = ("\n⚠️ I can't post there yet. Please give me **View Channel, Send Messages and Embed Links** "
                    "in that channel (I won't change channel permissions myself).")
        await interaction.response.send_message(
            f"✅ **{feature.name}** → {channel.mention}{warn}", ephemeral=True)

    # ------------------------------------------------------------ giving roles
    async def _change_role(self, interaction: discord.Interaction, member: discord.Member,
                           role: discord.Role, add: bool):
        actor = interaction.user
        if role.is_default() or role.managed:
            return await interaction.response.send_message("I can't hand out that role.", ephemeral=True)
        if not _role_matches(role, allowed_role_entries(actor)):
            return await interaction.response.send_message(
                "You can't give or remove that role. It isn't on your allowed list.", ephemeral=True)
        if role_is_dangerous(role):
            return await interaction.response.send_message(
                "That role has staff-level permissions, so the bot will never hand it out.", ephemeral=True)
        me = interaction.guild.me
        if role >= me.top_role:
            return await interaction.response.send_message(
                "That role is above my own role, so Discord won't let me assign it. "
                "(Only a server admin can change role order.)", ephemeral=True)
        has = role in member.roles
        if add and has:
            return await interaction.response.send_message(f"{member.mention} already has {role.mention}.", ephemeral=True)
        if not add and not has:
            return await interaction.response.send_message(f"{member.mention} doesn't have {role.mention}.", ephemeral=True)
        await interaction.response.defer(ephemeral=True)
        reason = f"{actor} ({actor.id}) via bot"
        if add:
            await member.add_roles(role, reason=reason)
        else:
            await member.remove_roles(role, reason=reason)
        verb = "gave" if add else "removed"
        await interaction.followup.send(f"✅ {verb.title()} **{role.name}** {'to' if add else 'from'} {member.mention}.",
                                        ephemeral=True)
        await send_log(interaction.guild, make_embed(
            "🎭 Role change", f"{actor.mention} {verb} **{role.name}** {'to' if add else 'from'} {member.mention}."))

    @app_commands.command(name="giverole", description="Give a whitelisted role to a member.")
    @app_commands.describe(member="Member", role="Role to give")
    @gate(level=5, dept=("creator", "event", "esports"), cat="Roles")
    async def giverole(self, interaction: discord.Interaction, member: discord.Member, role: discord.Role):
        await self._change_role(interaction, member, role, add=True)

    @app_commands.command(name="takerole", description="Remove a whitelisted role from a member.")
    @app_commands.describe(member="Member", role="Role to remove")
    @gate(level=5, dept=("creator", "event", "esports"), cat="Roles")
    async def takerole(self, interaction: discord.Interaction, member: discord.Member, role: discord.Role):
        await self._change_role(interaction, member, role, add=False)

    @app_commands.command(name="creatorlist", description="List members with the Creator role.")
    @gate(level=5, dept=("creator",), cat="Roles")
    async def creatorlist(self, interaction: discord.Interaction):
        entries = [config.get("creator_role", "Creator")]
        people = [m for m in interaction.guild.members if member_has(m, entries) and not m.bot]
        text = ", ".join(m.mention for m in people) or "Nobody has the Creator role yet."
        await interaction.response.send_message(
            embed=make_embed(f"Creators ({len(people)})", clip(text, 4000)), ephemeral=True)

    # ------------------------------------------------------------ staff tools
    @app_commands.command(name="stafflist", description="Show staff members by rank.")
    @gate(level=5, cat="Admin")
    async def stafflist(self, interaction: discord.Interaction):
        guild = interaction.guild
        seen: set = set()
        e = make_embed("👥 Staff list")
        for key in ("founder", "owner", "co_owner", "administrator", "head_moderator", "moderator", "support"):
            entries = config.get(f"staff_roles.{key}", [])
            people = [m for m in guild.members
                      if not m.bot and m.id not in seen and member_has(m, entries)]
            seen.update(m.id for m in people)
            if people:
                e.add_field(name=PRETTY.get({"founder": 8, "owner": 7, "co_owner": 6, "administrator": 5,
                                             "head_moderator": 4, "moderator": 3, "support": 2}[key]),
                            value=clip(", ".join(m.mention for m in people), 1000), inline=False)
        if not e.fields:
            e.description = "No staff found. Run `/permissions` to check that role names match."
        await interaction.response.send_message(embed=e, ephemeral=True)

    @app_commands.command(name="permissions", description="Check a member's bot rank and find config problems.")
    @app_commands.describe(member="Member to check (default: you)")
    @gate(level=5, cat="Admin")
    async def permissions(self, interaction: discord.Interaction, member: Optional[discord.Member] = None):
        member = member or interaction.user
        depts = ", ".join(DEPT_PRETTY[d] for d in sorted(dept_set(member))) or "None"
        tier = vylo_tier(member)
        e = make_embed("🔐 Permission check", member.mention)
        e.add_field(name="Bot rank", value=PRETTY[staff_level(member)])
        e.add_field(name="Department", value=depts)
        e.add_field(name="VYLO tier", value=TIER_PRETTY[tier - 1] if tier else "None")
        missing = missing_config_roles(interaction.guild)
        e.add_field(name="Config roles with no match in this server",
                    value=clip("\n".join(missing), 1000) if missing else "None ✅", inline=False)
        await interaction.response.send_message(embed=e, ephemeral=True)

    @app_commands.command(name="staffstats", description="Moderation activity over the last 30 days.")
    @app_commands.describe(member="A staff member (leave empty for the top 10)")
    @gate(level=6, cat="Admin")
    async def staffstats(self, interaction: discord.Interaction, member: Optional[discord.Member] = None):
        since = now_ts() - 30 * 86400
        gid = interaction.guild.id
        if member:
            rows = db.query("SELECT action, COUNT(*) AS c FROM cases WHERE guild_id=? AND mod_id=? "
                            "AND created_at>=? GROUP BY action ORDER BY c DESC", (gid, member.id, since))
            text = "\n".join(f"**{r['action']}**: {r['c']}" for r in rows) or "No actions in the last 30 days."
            title = f"Activity: {member.display_name}"
        else:
            rows = db.query("SELECT mod_id, COUNT(*) AS c FROM cases WHERE guild_id=? AND created_at>=? "
                            "AND mod_id != ? GROUP BY mod_id ORDER BY c DESC LIMIT 10",
                            (gid, since, self.bot.user.id))
            text = "\n".join(f"<@{r['mod_id']}>: {r['c']}" for r in rows) or "No actions in the last 30 days."
            title = "Top moderators (30 days)"
        await interaction.response.send_message(embed=make_embed(title, text), ephemeral=True)

    # ------------------------------------------------------------ owner / founder
    @app_commands.command(name="reload", description="Reload config.json without restarting the bot.")
    @gate(level=7, cat="Admin")
    async def reload(self, interaction: discord.Interaction):
        try:
            config.reload()
        except (OSError, ValueError) as exc:
            return await interaction.response.send_message(
                f"❌ config.json has a problem, so I kept the old settings:\n`{exc}`", ephemeral=True)
        await interaction.response.send_message("✅ config.json reloaded.", ephemeral=True)

    @app_commands.command(name="shutdown", description="Turn the bot off.")
    @gate(level=8, cat="Admin")
    async def shutdown(self, interaction: discord.Interaction):
        await interaction.response.send_message("👋 Shutting down. Start me again from Wispbyte.", ephemeral=True)
        await self.bot.close()


async def setup(bot: commands.Bot):
    await bot.add_cog(Admin(bot))
