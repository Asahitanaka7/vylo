"""VYLO client commands and community posting commands.

Everything here only sends messages / stores data in the bot's own database.
"""
import datetime as dt
from typing import Optional

import discord
from discord import app_commands
from discord.ext import commands

from common import (config, make_embed, get_setting, set_setting, get_channel, post_channel,
                    send_log, find_ping_role, check_cooldown, fmt_duration, clip)
from perms import gate, staff_level, member_has

STATUS_MAP = {
    "operational": ("🟢", "Operational"),
    "maintenance": ("🟠", "Maintenance"),
    "update_soon": ("🔵", "Update coming soon"),
    "issues": ("🔴", "Known issues"),
}


def vcfg(key: str, default=None):
    return config.get(f"vylo.{key}", default)


def current_version() -> str:
    return get_setting("version", vcfg("version", "v1"))


class BugModal(discord.ui.Modal, title="Report a bug"):
    summary = discord.ui.TextInput(label="Short summary", max_length=100)
    details = discord.ui.TextInput(label="What happened?", style=discord.TextStyle.paragraph,
                                   max_length=1500)
    steps = discord.ui.TextInput(label="Steps to reproduce", style=discord.TextStyle.paragraph,
                                 required=False, max_length=1000)
    version = discord.ui.TextInput(label="VYLO version", required=False, max_length=30)

    def __init__(self):
        super().__init__()
        self.version.default = current_version()

    async def on_submit(self, interaction: discord.Interaction):
        e = make_embed(f"🐞 {self.summary.value}", self.details.value, color=0xE74C3C)
        if self.steps.value:
            e.add_field(name="Steps to reproduce", value=clip(self.steps.value, 1000), inline=False)
        e.add_field(name="Version", value=self.version.value or "unknown")
        e.set_author(name=str(interaction.user), icon_url=interaction.user.display_avatar.url)
        e.set_footer(text=f"User ID: {interaction.user.id}")
        msg, err = await post_channel(interaction.guild, "bugs", embed=e)
        if err:
            return await interaction.response.send_message(err, ephemeral=True)
        await interaction.response.send_message("✅ Thanks! Your bug report was sent to the team.",
                                                ephemeral=True)


class PostUpdateModal(discord.ui.Modal, title="Post a VYLO update"):
    f_version = discord.ui.TextInput(label="Version", max_length=30)
    f_title = discord.ui.TextInput(label="Update title", max_length=150)
    f_notes = discord.ui.TextInput(label="What's new (one item per line)",
                                   style=discord.TextStyle.paragraph, max_length=3000)

    def __init__(self, role: Optional[discord.Role]):
        super().__init__()
        self.role = role
        self.f_version.default = current_version()

    async def on_submit(self, interaction: discord.Interaction):
        version = self.f_version.value.strip()
        lines = [ln.strip().lstrip("-•* ") for ln in self.f_notes.value.splitlines() if ln.strip()]
        notes = "\n".join(f"• {ln}" for ln in lines)
        e = make_embed(f"🚀 VYLO {version} - {self.f_title.value}", notes)
        e.set_footer(text=f"Posted by {interaction.user.display_name}")
        mentions = discord.AllowedMentions(roles=[self.role]) if self.role else discord.AllowedMentions.none()
        msg, err = await post_channel(interaction.guild, "updates",
                                      content=self.role.mention if self.role else None,
                                      embed=e, allowed_mentions=mentions)
        if err:
            return await interaction.response.send_message(err, ephemeral=True)
        set_setting("version", version)
        set_setting("version_date", dt.datetime.now(dt.timezone.utc).strftime("%d %b %Y"))
        set_setting("changelog", notes)
        await interaction.response.send_message(f"✅ Update posted: {msg.jump_url}", ephemeral=True)
        log = make_embed("📣 Update posted", f"{interaction.user.mention} posted **{version}**: {msg.jump_url}")
        await send_log(interaction.guild, log)


class VyloCommands(commands.Cog, name="VYLO"):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    # ------------------------------------------------------------ client info
    @app_commands.command(name="download", description="Get the latest VYLO download link.")
    @gate(cat="VYLO")
    async def download(self, interaction: discord.Interaction):
        url = vcfg("download_url", "")
        if not url.startswith(("http://", "https://")):
            return await interaction.response.send_message(
                "The download link hasn't been published yet. Watch the announcements channel!",
                ephemeral=True)
        e = make_embed(f"Download {vcfg('name', 'VYLO')} {current_version()}", vcfg("tagline", ""))
        view = discord.ui.View()
        view.add_item(discord.ui.Button(label="Download", style=discord.ButtonStyle.link, url=url))
        site = vcfg("website_url", "")
        if site.startswith(("http://", "https://")):
            view.add_item(discord.ui.Button(label="Website", style=discord.ButtonStyle.link, url=site))
        await interaction.response.send_message(embed=e, view=view)

    @app_commands.command(name="version", description="The current VYLO version and status.")
    @gate(cat="VYLO")
    async def version(self, interaction: discord.Interaction):
        emoji, label = STATUS_MAP.get(get_setting("status", "operational"), STATUS_MAP["operational"])
        e = make_embed(f"{vcfg('name', 'VYLO')} {current_version()}")
        e.add_field(name="Released", value=get_setting("version_date", vcfg("release_date", "") or "Not announced"))
        e.add_field(name="Status", value=f"{emoji} {label}")
        await interaction.response.send_message(embed=e)

    @app_commands.command(name="changelog", description="What's new in the latest VYLO update.")
    @gate(level=1, cat="VYLO")
    async def changelog(self, interaction: discord.Interaction):
        text = get_setting("changelog")
        if not text:
            items = vcfg("changelog", [])
            text = "\n".join(f"• {i}" for i in items) if items else "No changelog has been posted yet."
        await interaction.response.send_message(embed=make_embed(f"Changelog - {current_version()}", text))

    @app_commands.command(name="features", description="What's inside VYLO.")
    @gate(level=1, cat="VYLO")
    async def features(self, interaction: discord.Interaction):
        e = make_embed(f"{vcfg('name', 'VYLO')} features", vcfg("tagline", ""))
        for tab, desc in vcfg("features", {}).items():
            e.add_field(name=tab, value=clip(desc, 300) or "-", inline=True)
        await interaction.response.send_message(embed=e)

    @app_commands.command(name="roadmap", description="What's coming to VYLO.")
    @gate(level=1, cat="VYLO")
    async def roadmap(self, interaction: discord.Interaction):
        items = vcfg("roadmap", [])
        if not items:
            return await interaction.response.send_message("The roadmap isn't public yet.", ephemeral=True)
        lines = []
        for i in items:
            line = f"**{i.get('title', '?')}** - {i.get('status', 'Coming soon')}"
            if i.get("note"):
                line += f"\n└ {i['note']}"
            lines.append(line)
        await interaction.response.send_message(embed=make_embed("🗺️ VYLO roadmap", "\n\n".join(lines)))

    @app_commands.command(name="theme", description="See VYLO themes.")
    @app_commands.describe(name="A theme name (leave empty to list all)")
    @gate(level=1, cat="VYLO")
    async def theme(self, interaction: discord.Interaction, name: Optional[str] = None):
        themes = vcfg("themes", [])
        if name:
            themes = [t for t in themes if name.lower() in t.get("name", "").lower()]
        if not themes:
            return await interaction.response.send_message("No theme found.", ephemeral=True)
        e = make_embed("🎨 VYLO themes")
        for t in themes:
            e.add_field(name=f"{t.get('name', '?')} - {t.get('status', 'Coming soon')}",
                        value=t.get("description", "-"), inline=False)
        await interaction.response.send_message(embed=e)

    @app_commands.command(name="faq", description="Answers to common questions.")
    @app_commands.describe(question="Pick a question")
    @gate(cat="VYLO")
    async def faq(self, interaction: discord.Interaction, question: Optional[str] = None):
        items = vcfg("faq", [])
        if not items:
            return await interaction.response.send_message("No FAQ yet.", ephemeral=True)
        if question is None:
            lines = "\n".join(f"• {i['q']}" for i in items)
            return await interaction.response.send_message(
                embed=make_embed("❓ FAQ", lines + "\n\nUse `/faq question:` to read an answer."),
                ephemeral=True)
        item = None
        if question.isdigit() and int(question) < len(items):
            item = items[int(question)]
        else:
            item = next((i for i in items if question.lower() in i["q"].lower()), None)
        if item is None:
            return await interaction.response.send_message("I couldn't find that question.", ephemeral=True)
        await interaction.response.send_message(embed=make_embed(item["q"], item["a"]))

    @faq.autocomplete("question")
    async def faq_autocomplete(self, interaction: discord.Interaction, current: str):
        items = vcfg("faq", [])
        return [
            app_commands.Choice(name=clip(i["q"], 100), value=str(idx))
            for idx, i in enumerate(items) if current.lower() in i["q"].lower()
        ][:25]

    @app_commands.command(name="beta", description="Early build info for VYLO Private and Elite.")
    @gate(level=5, tier=3, cat="VYLO")
    async def beta(self, interaction: discord.Interaction):
        text = vcfg("beta_info", "") or "No beta information is available right now."
        await interaction.response.send_message(embed=make_embed("🧪 VYLO beta", text), ephemeral=True)

    # ------------------------------------------------------------ status
    status_group = app_commands.Group(name="status", description="VYLO service status")

    @status_group.command(name="view", description="See the current VYLO status.")
    @gate(cat="VYLO")
    async def status_view(self, interaction: discord.Interaction):
        emoji, label = STATUS_MAP.get(get_setting("status", "operational"), STATUS_MAP["operational"])
        e = make_embed(f"{emoji} {label}", get_setting("status_note", "") or None)
        await interaction.response.send_message(embed=e)

    @status_group.command(name="set", description="Set the VYLO status.")
    @app_commands.describe(state="Current state", note="Optional note shown with the status")
    @app_commands.choices(state=[
        app_commands.Choice(name="Operational", value="operational"),
        app_commands.Choice(name="Maintenance", value="maintenance"),
        app_commands.Choice(name="Update coming soon", value="update_soon"),
        app_commands.Choice(name="Known issues", value="issues"),
    ])
    @gate(level=5, cat="Admin")
    async def status_set(self, interaction: discord.Interaction, state: app_commands.Choice[str],
                         note: Optional[app_commands.Range[str, 1, 300]] = None):
        set_setting("status", state.value)
        set_setting("status_note", note or "")
        await interaction.response.send_message(f"✅ Status set to **{state.name}**.", ephemeral=True)
        await send_log(interaction.guild, make_embed(
            "🛰️ Status changed", f"{interaction.user.mention} set the status to **{state.name}**."))

    # ------------------------------------------------------------ community posting
    @app_commands.command(name="suggest", description="Send a suggestion to the team.")
    @app_commands.describe(suggestion="Your idea")
    @gate(level=1, cat="Community")
    async def suggest(self, interaction: discord.Interaction, suggestion: app_commands.Range[str, 10, 1000]):
        wait = check_cooldown(interaction.user.id, "suggest", 30)
        if wait:
            return await interaction.response.send_message(f"Please wait {wait:.0f}s.", ephemeral=True)
        e = make_embed("💡 New suggestion", suggestion)
        e.set_author(name=interaction.user.display_name, icon_url=interaction.user.display_avatar.url)
        msg, err = await post_channel(interaction.guild, "suggestions", embed=e)
        if err:
            return await interaction.response.send_message(err, ephemeral=True)
        for emoji in ("👍", "👎"):
            try:
                await msg.add_reaction(emoji)
            except discord.HTTPException:
                break
        await interaction.response.send_message("✅ Suggestion sent. Thank you!", ephemeral=True)

    @app_commands.command(name="report", description="Report a member to the staff (private).")
    @app_commands.describe(member="Who you're reporting", reason="What happened",
                           message_link="Link to the message (optional)")
    @gate(level=1, cat="Community")
    async def report(self, interaction: discord.Interaction, member: discord.Member,
                     reason: app_commands.Range[str, 5, 500],
                     message_link: Optional[app_commands.Range[str, 1, 200]] = None):
        if member.id == interaction.user.id:
            return await interaction.response.send_message("You can't report yourself.", ephemeral=True)
        wait = check_cooldown(interaction.user.id, "report", 60)
        if wait:
            return await interaction.response.send_message(f"Please wait {wait:.0f}s.", ephemeral=True)
        e = make_embed("🚨 New report", reason, color=0xE74C3C)
        e.add_field(name="Reported", value=f"{member.mention} (`{member.id}`)")
        e.add_field(name="Reporter", value=f"{interaction.user.mention} (`{interaction.user.id}`)")
        e.add_field(name="Channel", value=f"<#{interaction.channel_id}>")
        if message_link:
            e.add_field(name="Message", value=clip(message_link, 200), inline=False)
        msg, err = await post_channel(interaction.guild, "reports", embed=e)
        if err:
            return await interaction.response.send_message(err, ephemeral=True)
        await interaction.response.send_message("✅ Your report was sent privately to the staff.", ephemeral=True)

    @app_commands.command(name="bugreport", description="Report a VYLO bug.")
    @gate(level=1, cat="Community")
    async def bugreport(self, interaction: discord.Interaction):
        if get_channel(interaction.guild, "bugs") is None:
            return await interaction.response.send_message(
                "Bug reports aren't set up yet. Ask an admin to run `/setchannel`.", ephemeral=True)
        wait = check_cooldown(interaction.user.id, "bugreport", 60)
        if wait:
            return await interaction.response.send_message(f"Please wait {wait:.0f}s.", ephemeral=True)
        await interaction.response.send_modal(BugModal())

    @app_commands.command(name="showcase", description="Share a clip, screenshot or link with the community.")
    @app_commands.describe(title="Title", link="A link (YouTube, Medal, ...)",
                           image="An image or video file", description="Optional text")
    @gate(level=1, cat="Community")
    async def showcase(self, interaction: discord.Interaction, title: app_commands.Range[str, 1, 100],
                       link: Optional[app_commands.Range[str, 1, 300]] = None,
                       image: Optional[discord.Attachment] = None,
                       description: Optional[app_commands.Range[str, 1, 500]] = None):
        if not link and not image:
            return await interaction.response.send_message("Add a link or attach an image/video.", ephemeral=True)
        if link and not link.startswith(("http://", "https://")):
            return await interaction.response.send_message("The link must start with http:// or https://", ephemeral=True)
        member = interaction.user
        exempt = staff_level(member) >= 2 or member_has(member, [config.get("creator_role", "Creator")])
        if not exempt:
            wait = check_cooldown(member.id, "showcase", 600)
            if wait:
                return await interaction.response.send_message(
                    f"You can post again in {fmt_duration(wait)}.", ephemeral=True)
        e = make_embed(f"✨ {title}", description)
        e.set_author(name=member.display_name, icon_url=member.display_avatar.url)
        if link:
            e.add_field(name="Link", value=link, inline=False)
        if image:
            if (image.content_type or "").startswith("image/"):
                e.set_image(url=image.url)
            else:
                e.add_field(name="File", value=f"[{image.filename}]({image.url})", inline=False)
        msg, err = await post_channel(interaction.guild, "showcase", embed=e)
        if err:
            return await interaction.response.send_message(err, ephemeral=True)
        await interaction.response.send_message(f"✅ Posted: {msg.jump_url}", ephemeral=True)

    # ------------------------------------------------------------ update announcements
    @app_commands.command(name="postupdate", description="Post a VYLO update announcement.")
    @app_commands.describe(ping="Ping the News Ping role?")
    @gate(level=5, cat="Admin")
    async def postupdate(self, interaction: discord.Interaction, ping: bool = False):
        if get_channel(interaction.guild, "updates") is None:
            return await interaction.response.send_message(
                "Set the updates channel first with `/setchannel`.", ephemeral=True)
        role = find_ping_role(interaction.guild, "news") if ping else None
        await interaction.response.send_modal(PostUpdateModal(role))


async def setup(bot: commands.Bot):
    await bot.add_cog(VyloCommands(bot))
