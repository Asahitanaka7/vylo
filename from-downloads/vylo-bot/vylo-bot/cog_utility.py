"""General, utility and fun commands. All read-only or bot-side only."""
import platform
import random
import time
from typing import Optional

import discord
from discord import app_commands
from discord.ext import commands, tasks

from common import (config, db, make_embed, parse_duration, fmt_duration, now_ts, clip)
from perms import Gate, gate, staff_level, PRETTY

CATEGORY_ORDER = ["General", "VYLO", "Community", "Utility", "Fun", "Events", "Moderation", "Roles", "Admin"]

EIGHT_BALL = [
    "It is certain.", "Without a doubt.", "Yes, definitely.", "Most likely.",
    "Signs point to yes.", "Ask again later.", "Cannot predict now.",
    "Don't count on it.", "My sources say no.", "Very doubtful.",
]


class Utility(commands.Cog, name="Utility"):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    async def cog_load(self):
        self.reminder_loop.start()

    async def cog_unload(self):
        self.reminder_loop.cancel()

    # ------------------------------------------------------------ help
    @app_commands.command(name="help", description="See the commands you can use.")
    @app_commands.describe(command="A command to get details about, e.g. mute")
    @gate(cat="General")
    async def help_cmd(self, interaction: discord.Interaction, command: Optional[str] = None):
        member = interaction.user
        leaves = [c for c in self.bot.tree.walk_commands() if isinstance(c, app_commands.Command)]

        if command:
            name = command.strip().lstrip("/").lower()
            target = next((c for c in leaves if c.qualified_name == name), None)
            if target is None:
                return await interaction.response.send_message(
                    f"I don't have a command called `{name}`.", ephemeral=True)
            spec = getattr(target.callback, "__gate__", Gate())
            e = make_embed(f"/{target.qualified_name}", target.description)
            e.add_field(name="Who can use it", value=spec.requirement_text(), inline=False)
            options = ", ".join(
                f"`{p.name}`" + ("" if p.required else " (optional)") for p in target.parameters)
            if options:
                e.add_field(name="Options", value=options, inline=False)
            return await interaction.response.send_message(embed=e, ephemeral=True)

        by_cat: dict = {}
        for c in leaves:
            spec = getattr(c.callback, "__gate__", Gate())
            if spec.allows(member):
                by_cat.setdefault(spec.cat, []).append(f"`/{c.qualified_name}`")
        e = make_embed("VYLO bot commands", "Here's everything **you** can use. "
                       "Use `/help command:<name>` for details.")
        order = [c for c in CATEGORY_ORDER if c in by_cat] + [c for c in by_cat if c not in CATEGORY_ORDER]
        for cat in order:
            e.add_field(name=cat, value=clip(" ".join(sorted(by_cat[cat])), 1024), inline=False)
        e.set_footer(text=f"Your rank: {PRETTY[staff_level(member)]}")
        await interaction.response.send_message(embed=e, ephemeral=True)

    # ------------------------------------------------------------ bot info
    @app_commands.command(name="ping", description="Check if the bot is alive.")
    @gate(cat="General")
    async def ping(self, interaction: discord.Interaction):
        await interaction.response.send_message(f"🏓 Pong! {self.bot.latency * 1000:.0f} ms")

    @app_commands.command(name="botinfo", description="Information about this bot.")
    @gate(level=1, cat="Utility")
    async def botinfo(self, interaction: discord.Interaction):
        e = make_embed("VYLO bot")
        e.add_field(name="Latency", value=f"{self.bot.latency * 1000:.0f} ms")
        e.add_field(name="Uptime", value=fmt_duration(time.time() - self.bot.start_time))
        e.add_field(name="Commands", value=str(sum(
            1 for c in self.bot.tree.walk_commands() if isinstance(c, app_commands.Command))))
        e.add_field(name="discord.py", value=discord.__version__)
        e.add_field(name="Python", value=platform.python_version())
        await interaction.response.send_message(embed=e)

    @app_commands.command(name="uptime", description="How long the bot has been running.")
    @gate(level=1, cat="Utility")
    async def uptime(self, interaction: discord.Interaction):
        await interaction.response.send_message(
            f"⏱️ Online for **{fmt_duration(time.time() - self.bot.start_time)}**.")

    # ------------------------------------------------------------ server / user info
    @app_commands.command(name="serverinfo", description="Information about this server.")
    @gate(cat="General")
    async def serverinfo(self, interaction: discord.Interaction):
        g = interaction.guild
        e = make_embed(g.name)
        if g.icon:
            e.set_thumbnail(url=g.icon.url)
        e.add_field(name="Owner", value=f"<@{g.owner_id}>")
        e.add_field(name="Members", value=str(g.member_count))
        e.add_field(name="Created", value=discord.utils.format_dt(g.created_at, "D"))
        e.add_field(name="Channels", value=f"{len(g.text_channels)} text • {len(g.voice_channels)} voice")
        e.add_field(name="Roles", value=str(len(g.roles)))
        e.add_field(name="Boosts", value=str(g.premium_subscription_count or 0))
        await interaction.response.send_message(embed=e)

    @app_commands.command(name="membercount", description="How many people are in the server.")
    @gate(level=1, cat="Utility")
    async def membercount(self, interaction: discord.Interaction):
        g = interaction.guild
        bots = sum(1 for m in g.members if m.bot)
        await interaction.response.send_message(
            f"👥 **{g.member_count}** members ({g.member_count - bots} people, {bots} bots).")

    @app_commands.command(name="userinfo", description="Information about a member.")
    @app_commands.describe(member="Who to look up (default: you)")
    @gate(level=1, cat="Utility")
    async def userinfo(self, interaction: discord.Interaction, member: Optional[discord.Member] = None):
        member = member or interaction.user
        roles = [r.mention for r in reversed(member.roles) if not r.is_default()]
        e = make_embed(str(member))
        e.set_thumbnail(url=member.display_avatar.url)
        e.add_field(name="ID", value=str(member.id))
        e.add_field(name="Account created", value=discord.utils.format_dt(member.created_at, "R"))
        e.add_field(name="Joined", value=discord.utils.format_dt(member.joined_at, "R") if member.joined_at else "?")
        e.add_field(name="Bot rank", value=PRETTY[staff_level(member)])
        e.add_field(name="Top role", value=member.top_role.mention)
        e.add_field(name=f"Roles ({len(roles)})", value=clip(" ".join(roles[:15]) or "None", 1024), inline=False)
        await interaction.response.send_message(embed=e)

    @app_commands.command(name="avatar", description="Show someone's avatar.")
    @app_commands.describe(member="Whose avatar (default: yours)")
    @gate(level=1, cat="Utility")
    async def avatar(self, interaction: discord.Interaction, member: Optional[discord.Member] = None):
        member = member or interaction.user
        e = make_embed(f"{member.display_name}'s avatar")
        e.set_image(url=member.display_avatar.url)
        await interaction.response.send_message(embed=e)

    @app_commands.command(name="roleinfo", description="Information about a role (read-only).")
    @app_commands.describe(role="The role to look up")
    @gate(level=1, cat="Utility")
    async def roleinfo(self, interaction: discord.Interaction, role: discord.Role):
        e = make_embed(role.name, color=role.color.value or 0x99AAB5)
        e.add_field(name="ID", value=str(role.id))
        e.add_field(name="Members", value=str(len(role.members)))
        e.add_field(name="Position", value=str(role.position))
        e.add_field(name="Color", value=str(role.color))
        e.add_field(name="Mentionable", value="Yes" if role.mentionable else "No")
        e.add_field(name="Created", value=discord.utils.format_dt(role.created_at, "R"))
        await interaction.response.send_message(embed=e)

    @app_commands.command(name="channelinfo", description="Information about a channel (read-only).")
    @app_commands.describe(channel="The channel to look up (default: this one)")
    @gate(level=1, cat="Utility")
    async def channelinfo(self, interaction: discord.Interaction,
                          channel: Optional[discord.abc.GuildChannel] = None):
        channel = channel or interaction.channel
        e = make_embed(f"#{getattr(channel, 'name', 'channel')}")
        e.add_field(name="ID", value=str(channel.id))
        e.add_field(name="Type", value=str(channel.type).replace("_", " ").title())
        category = getattr(channel, "category", None)
        e.add_field(name="Category", value=category.name if category else "None")
        e.add_field(name="Created", value=discord.utils.format_dt(channel.created_at, "R"))
        slow = getattr(channel, "slowmode_delay", None)
        if slow is not None:
            e.add_field(name="Slowmode", value=f"{slow}s" if slow else "Off")
        topic = getattr(channel, "topic", None)
        if topic:
            e.add_field(name="Topic", value=clip(topic, 500), inline=False)
        await interaction.response.send_message(embed=e)

    # ------------------------------------------------------------ personal tools
    @app_commands.command(name="remind", description="Set a reminder.")
    @app_commands.describe(when="e.g. 30m, 2h, 1d 3h", text="What should I remind you about?")
    @gate(level=1, cat="Utility")
    async def remind(self, interaction: discord.Interaction, when: str,
                     text: app_commands.Range[str, 1, 500]):
        seconds = parse_duration(when)
        if not seconds or seconds < 10 or seconds > 90 * 86400:
            return await interaction.response.send_message(
                "Use a time like `30m`, `2h` or `1d 3h` (between 10 seconds and 90 days).", ephemeral=True)
        count = db.one("SELECT COUNT(*) AS c FROM reminders WHERE user_id = ?", (interaction.user.id,))["c"]
        if count >= 20:
            return await interaction.response.send_message(
                "You already have 20 active reminders.", ephemeral=True)
        due = now_ts() + seconds
        db.execute("INSERT INTO reminders (user_id, channel_id, text, due_at) VALUES (?, ?, ?, ?)",
                   (interaction.user.id, interaction.channel_id, text, due))
        await interaction.response.send_message(f"⏰ Okay! I'll remind you <t:{due}:R>.", ephemeral=True)

    @app_commands.command(name="afk", description="Set an AFK status. It clears when you talk again.")
    @app_commands.describe(reason="Why you're away")
    @gate(level=1, cat="Utility")
    async def afk(self, interaction: discord.Interaction,
                  reason: app_commands.Range[str, 1, 100] = "AFK"):
        db.execute(
            "INSERT INTO afk (user_id, reason, since) VALUES (?, ?, ?) "
            "ON CONFLICT(user_id) DO UPDATE SET reason = excluded.reason, since = excluded.since",
            (interaction.user.id, reason, now_ts()))
        await interaction.response.send_message(f"💤 You're now AFK: **{reason}**")

    # ------------------------------------------------------------ fun
    @app_commands.command(name="coinflip", description="Flip a coin.")
    @gate(level=1, cat="Fun")
    async def coinflip(self, interaction: discord.Interaction):
        await interaction.response.send_message(f"🪙 **{random.choice(['Heads', 'Tails'])}**!")

    @app_commands.command(name="roll", description="Roll dice.")
    @app_commands.describe(sides="Sides per die (default 6)", count="How many dice (default 1)")
    @gate(level=1, cat="Fun")
    async def roll(self, interaction: discord.Interaction,
                   sides: app_commands.Range[int, 2, 1000] = 6,
                   count: app_commands.Range[int, 1, 20] = 1):
        rolls = [random.randint(1, sides) for _ in range(count)]
        extra = f" = **{sum(rolls)}**" if count > 1 else ""
        await interaction.response.send_message(f"🎲 {', '.join(map(str, rolls))}{extra}")

    @app_commands.command(name="8ball", description="Ask the magic 8-ball.")
    @app_commands.describe(question="Your yes/no question")
    @gate(level=1, cat="Fun")
    async def eightball(self, interaction: discord.Interaction, question: app_commands.Range[str, 1, 200]):
        await interaction.response.send_message(f"🎱 **{question}**\n{random.choice(EIGHT_BALL)}")

    @app_commands.command(name="quote", description="A random VYLO tip or community quote.")
    @gate(level=1, cat="Fun")
    async def quote(self, interaction: discord.Interaction):
        quotes = config.get("quotes", [])
        if not quotes:
            return await interaction.response.send_message("No quotes have been added yet.", ephemeral=True)
        await interaction.response.send_message(f"💬 {random.choice(quotes)}")

    # ------------------------------------------------------------ listeners / loops
    @commands.Cog.listener()
    async def on_message(self, message: discord.Message):
        if message.author.bot or message.guild is None:
            return
        gid = config.get("guild_id", 0)
        if gid and message.guild.id != gid:
            return
        none = discord.AllowedMentions.none()
        try:
            if db.one("SELECT 1 FROM afk WHERE user_id = ?", (message.author.id,)):
                db.execute("DELETE FROM afk WHERE user_id = ?", (message.author.id,))
                await message.channel.send(
                    f"👋 Welcome back {message.author.mention}, I removed your AFK.",
                    delete_after=8, allowed_mentions=none)
            seen = set()
            for m in message.mentions:
                if m.bot or m.id == message.author.id or m.id in seen:
                    continue
                seen.add(m.id)
                row = db.one("SELECT * FROM afk WHERE user_id = ?", (m.id,))
                if row:
                    await message.channel.send(
                        f"💤 **{m.display_name}** is AFK: {clip(row['reason'], 100)} (since <t:{row['since']}:R>)",
                        delete_after=10, allowed_mentions=none)
        except discord.HTTPException:
            pass

    @tasks.loop(seconds=20)
    async def reminder_loop(self):
        rows = db.query("SELECT * FROM reminders WHERE due_at <= ?", (now_ts(),))
        for r in rows:
            db.execute("DELETE FROM reminders WHERE id = ?", (r["id"],))
            e = make_embed("⏰ Reminder", r["text"])
            sent = False
            try:
                user = self.bot.get_user(r["user_id"]) or await self.bot.fetch_user(r["user_id"])
                await user.send(embed=e)
                sent = True
            except (discord.Forbidden, discord.NotFound, discord.HTTPException):
                pass
            if not sent:
                ch = self.bot.get_channel(r["channel_id"])
                if ch is not None:
                    try:
                        await ch.send(
                            f"<@{r['user_id']}>", embed=e,
                            allowed_mentions=discord.AllowedMentions(users=[discord.Object(id=r["user_id"])]))
                    except discord.HTTPException:
                        pass

    @reminder_loop.before_loop
    async def _before_reminders(self):
        await self.bot.wait_until_ready()


async def setup(bot: commands.Bot):
    await bot.add_cog(Utility(bot))
