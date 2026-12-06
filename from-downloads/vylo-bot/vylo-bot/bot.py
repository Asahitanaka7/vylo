"""VYLO Discord bot - entry point.

Run with:  python bot.py
The token is read from the DISCORD_TOKEN environment variable or a .env file.

SAFETY: this bot never creates/edits/deletes channels, roles or server settings.
It only reads them, sends messages, and takes member-level actions (timeout,
kick, ban, delete messages, nicknames, and giving/removing whitelisted roles).
"""
import logging
import os
import sys
import time

import discord
from discord import app_commands
from discord.ext import commands

from common import BASE_DIR, config
from perms import NotAllowed

log = logging.getLogger("vylo")

EXTENSIONS = [
    "cog_utility",
    "cog_vylo",
    "cog_moderation",
    "cog_events",
    "cog_admin",
]


def load_env_file() -> None:
    path = BASE_DIR / ".env"
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


class VyloTree(app_commands.CommandTree):
    async def on_error(self, interaction: discord.Interaction, error: app_commands.AppCommandError):
        original = getattr(error, "original", error)
        if isinstance(error, NotAllowed):
            text = error.message
        elif isinstance(error, app_commands.CommandOnCooldown):
            text = f"Slow down - try again in {error.retry_after:.0f}s."
        elif isinstance(error, app_commands.CheckFailure):
            text = "You can't use that command."
        elif isinstance(original, discord.Forbidden):
            text = ("Discord blocked that: I'm missing a permission (or my role is too low) "
                    "for this action. Nothing was changed.")
        else:
            name = interaction.command.qualified_name if interaction.command else "?"
            log.error("Error in /%s", name, exc_info=error)
            text = "Something went wrong. The error was logged - please tell the bot owner."
        try:
            if interaction.response.is_done():
                await interaction.followup.send(text, ephemeral=True)
            else:
                await interaction.response.send_message(text, ephemeral=True)
        except discord.HTTPException:
            pass


class VyloBot(commands.Bot):
    def __init__(self):
        intents = discord.Intents.default()
        intents.members = True  # needed to read members' roles (enable in Developer Portal)
        super().__init__(
            command_prefix=commands.when_mentioned,
            intents=intents,
            tree_cls=VyloTree,
            help_command=None,
            allowed_mentions=discord.AllowedMentions.none(),
            activity=discord.Activity(type=discord.ActivityType.watching, name="VYLO | /help"),
        )
        self.start_time = time.time()

    async def setup_hook(self) -> None:
        for ext in EXTENSIONS:
            await self.load_extension(ext)
        gid = config.get("guild_id", 0)
        if gid:
            guild = discord.Object(id=gid)
            self.tree.copy_global_to(guild=guild)
            synced = await self.tree.sync(guild=guild)
        else:
            synced = await self.tree.sync()
        log.info("Registered %d slash commands", len(synced))

    async def on_ready(self) -> None:
        log.info("Logged in as %s (%s) in %d server(s)", self.user, self.user.id, len(self.guilds))


def main() -> None:
    load_env_file()
    token = os.environ.get("DISCORD_TOKEN")
    if not token:
        print("No token found. Set DISCORD_TOKEN (environment variable) or put "
              "DISCORD_TOKEN=your_token in a file named .env next to bot.py.")
        sys.exit(1)
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    VyloBot().run(token, log_handler=None)


if __name__ == "__main__":
    main()
