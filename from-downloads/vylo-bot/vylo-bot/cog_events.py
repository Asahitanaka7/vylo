"""Events, polls and giveaways. Messages and reactions only."""
import random
from typing import Optional

import discord
from discord import app_commands
from discord.ext import commands, tasks

from common import (config, db, make_embed, parse_duration, fmt_duration, now_ts, clip,
                    find_ping_role, send_log)
from perms import gate

NUMS = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"]
EVENT_ACCESS = dict(level=5, dept=("event", "esports"), cat="Events")


class Events(commands.Cog, name="Events"):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    async def cog_load(self):
        self.giveaway_loop.start()

    async def cog_unload(self):
        self.giveaway_loop.cancel()

    # ------------------------------------------------------------ polls
    @app_commands.command(name="poll", description="Start a reaction poll.")
    @app_commands.describe(question="The poll question", options="2-10 options separated by |")
    @gate(level=2, dept=("event", "esports"), cat="Events")
    async def poll(self, interaction: discord.Interaction, question: app_commands.Range[str, 1, 200],
                   options: app_commands.Range[str, 1, 1000]):
        opts = [o.strip() for o in options.split("|") if o.strip()]
        if not 2 <= len(opts) <= 10:
            return await interaction.response.send_message(
                "Give me 2 to 10 options separated by `|`, e.g. `Red | Blue | Green`.", ephemeral=True)
        e = make_embed(f"📊 {question}", "\n".join(f"{NUMS[i]}  {o}" for i, o in enumerate(opts)))
        e.set_footer(text=f"Poll by {interaction.user.display_name}")
        await interaction.response.send_message(embed=e)
        msg = await interaction.original_response()
        for i in range(len(opts)):
            try:
                await msg.add_reaction(NUMS[i])
            except discord.HTTPException:
                break

    # ------------------------------------------------------------ events
    @app_commands.command(name="event", description="Announce an event.")
    @app_commands.describe(title="Event name", starts_in="Time until it starts, e.g. 2h or 1d 3h",
                           description="Details", channel="Where to post (default: this channel)",
                           ping="Ping the Event Ping role?")
    @gate(**EVENT_ACCESS)
    async def event(self, interaction: discord.Interaction, title: app_commands.Range[str, 1, 150],
                    starts_in: str, description: app_commands.Range[str, 1, 1500],
                    channel: Optional[discord.TextChannel] = None, ping: bool = False):
        seconds = parse_duration(starts_in)
        if not seconds:
            return await interaction.response.send_message(
                "Use a time like `2h` or `1d 3h` for `starts_in`.", ephemeral=True)
        channel = channel or interaction.channel
        start = now_ts() + seconds
        e = make_embed(f"📅 {title}", description)
        e.add_field(name="Starts", value=f"<t:{start}:F> (<t:{start}:R>)", inline=False)
        e.set_footer(text=f"Hosted by {interaction.user.display_name}")
        role = find_ping_role(interaction.guild, "event") if ping else None
        mentions = discord.AllowedMentions(roles=[role]) if role else discord.AllowedMentions.none()
        try:
            msg = await channel.send(content=role.mention if role else None, embed=e, allowed_mentions=mentions)
        except discord.Forbidden:
            return await interaction.response.send_message(
                f"I can't post in {channel.mention}. I need View Channel + Send Messages + Embed Links there.",
                ephemeral=True)
        note = " (couldn't find the Event Ping role to ping)" if ping and role is None else ""
        await interaction.response.send_message(f"✅ Event posted: {msg.jump_url}{note}", ephemeral=True)

    # ------------------------------------------------------------ giveaways
    giveaway = app_commands.Group(name="giveaway", description="Run giveaways")

    @giveaway.command(name="start", description="Start a giveaway.")
    @app_commands.describe(prize="What's being given away", duration="e.g. 30m, 2h, 1d",
                           winners="Number of winners", channel="Where to post (default: this channel)",
                           ping="Ping the Giveaway Ping role?")
    @gate(**EVENT_ACCESS)
    async def giveaway_start(self, interaction: discord.Interaction, prize: app_commands.Range[str, 1, 200],
                             duration: str, winners: app_commands.Range[int, 1, 20] = 1,
                             channel: Optional[discord.TextChannel] = None, ping: bool = False):
        seconds = parse_duration(duration)
        if not seconds or seconds < 60 or seconds > 30 * 86400:
            return await interaction.response.send_message(
                "Use a duration between `1m` and `30d`, like `2h`.", ephemeral=True)
        channel = channel or interaction.channel
        ends = now_ts() + seconds
        e = make_embed("🎉 GIVEAWAY", f"**{prize}**\n\nReact with 🎉 to enter!")
        e.add_field(name="Ends", value=f"<t:{ends}:R>")
        e.add_field(name="Winners", value=str(winners))
        e.add_field(name="Hosted by", value=interaction.user.mention)
        role = find_ping_role(interaction.guild, "giveaway") if ping else None
        mentions = discord.AllowedMentions(roles=[role]) if role else discord.AllowedMentions.none()
        try:
            msg = await channel.send(content=role.mention if role else None, embed=e, allowed_mentions=mentions)
            await msg.add_reaction("🎉")
        except discord.Forbidden:
            return await interaction.response.send_message(
                f"I can't post/react in {channel.mention}. I need View Channel, Send Messages, Embed Links "
                f"and Add Reactions there.", ephemeral=True)
        gid = db.execute(
            "INSERT INTO giveaways (guild_id, channel_id, message_id, prize, winners, host_id, ends_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (interaction.guild.id, channel.id, msg.id, prize, winners, interaction.user.id, ends))
        await interaction.response.send_message(
            f"✅ Giveaway `#{gid}` started: {msg.jump_url}", ephemeral=True)

    @giveaway.command(name="end", description="End a giveaway right now.")
    @app_commands.describe(giveaway_id="The giveaway number shown when it started")
    @gate(**EVENT_ACCESS)
    async def giveaway_end(self, interaction: discord.Interaction, giveaway_id: int):
        row = db.one("SELECT * FROM giveaways WHERE id=? AND guild_id=?", (giveaway_id, interaction.guild.id))
        if row is None:
            return await interaction.response.send_message("No giveaway with that number.", ephemeral=True)
        if row["ended"]:
            return await interaction.response.send_message("That giveaway already ended. Use `/giveaway reroll`.", ephemeral=True)
        await interaction.response.defer(ephemeral=True)
        winners = await self.finish(row)
        await interaction.followup.send(
            f"✅ Ended. Winner(s): {', '.join(w.mention for w in winners) if winners else 'nobody (no valid entries)'}",
            ephemeral=True)

    @giveaway.command(name="reroll", description="Pick new winner(s) for an ended giveaway.")
    @app_commands.describe(giveaway_id="The giveaway number", count="How many new winners")
    @gate(**EVENT_ACCESS)
    async def giveaway_reroll(self, interaction: discord.Interaction, giveaway_id: int,
                              count: app_commands.Range[int, 1, 20] = 1):
        row = db.one("SELECT * FROM giveaways WHERE id=? AND guild_id=?", (giveaway_id, interaction.guild.id))
        if row is None:
            return await interaction.response.send_message("No giveaway with that number.", ephemeral=True)
        if not row["ended"]:
            return await interaction.response.send_message("That giveaway hasn't ended yet.", ephemeral=True)
        await interaction.response.defer(ephemeral=True)
        winners = await self.finish(row, reroll=True, count=count)
        await interaction.followup.send(
            "✅ Rerolled." if winners else "No other valid entries to pick from.", ephemeral=True)

    async def finish(self, row, reroll: bool = False, count: Optional[int] = None):
        """Ends (or rerolls) a giveaway. Returns the list of winning members."""
        guild = self.bot.get_guild(row["guild_id"])
        channel = guild.get_channel(row["channel_id"]) if guild else None
        db.execute("UPDATE giveaways SET ended=1 WHERE id=?", (row["id"],))
        if channel is None:
            return []
        try:
            message = await channel.fetch_message(row["message_id"])
        except discord.HTTPException:
            return []
        reaction = discord.utils.get(message.reactions, emoji="🎉")
        entrants = []
        if reaction is not None:
            async for user in reaction.users():
                member = guild.get_member(user.id)
                if member is not None and not user.bot:
                    entrants.append(member)
        previous = {int(x) for x in row["winner_ids"].split(",") if x}
        pool = [m for m in entrants if m.id not in previous] if reroll else entrants
        n = count or row["winners"]
        winners = random.sample(pool, min(n, len(pool))) if pool else []

        ids = previous | {w.id for w in winners}
        db.execute("UPDATE giveaways SET winner_ids=? WHERE id=?", (",".join(map(str, ids)), row["id"]))

        if not reroll:
            e = make_embed("🎉 GIVEAWAY ENDED",
                           f"**{row['prize']}**\n\nWinner(s): "
                           f"{', '.join(w.mention for w in winners) if winners else 'No valid entries'}")
            e.set_footer(text=f"Hosted by {guild.get_member(row['host_id']) or row['host_id']}")
            try:
                await message.edit(embed=e)  # edits the bot's own giveaway message only
            except discord.HTTPException:
                pass
        if winners:
            text = (f"🎉 Congratulations {', '.join(w.mention for w in winners)}! "
                    f"You won **{row['prize']}**!")
            try:
                await message.reply(text, mention_author=False,
                                    allowed_mentions=discord.AllowedMentions(users=winners))
            except discord.HTTPException:
                pass
        else:
            try:
                await message.reply("😢 Nobody entered, so there's no winner.", mention_author=False)
            except discord.HTTPException:
                pass
        return winners

    @tasks.loop(seconds=15)
    async def giveaway_loop(self):
        rows = db.query("SELECT * FROM giveaways WHERE ended=0 AND ends_at <= ?", (now_ts(),))
        for row in rows:
            try:
                await self.finish(row)
            except Exception:  # never let one broken giveaway stop the loop
                continue

    @giveaway_loop.before_loop
    async def _before_giveaways(self):
        await self.bot.wait_until_ready()


async def setup(bot: commands.Bot):
    await bot.add_cog(Events(bot))
