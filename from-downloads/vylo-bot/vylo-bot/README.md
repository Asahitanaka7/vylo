# VYLO Discord Bot

A slash-command bot for the VYLO server. **It never edits your channels, roles or
server settings.** It only reads them, sends messages, and takes member-level actions.

## What it will NEVER do
- Create, edit, delete or reorder channels or categories
- Change channel permissions (so no /lock, /slowmode, ticket panels)
- Create, edit, delete or reorder roles, or change role permissions
- Change server settings, emojis, webhooks or invites

## What it does
- Reads roles to decide who can use which command (rank system below)
- Sends messages/embeds in channels you choose with `/setchannel`
- Member actions: timeout, kick, ban, delete messages, nicknames
- Adds/removes **whitelisted** roles on members with `/giverole` and `/takerole`
  (never roles with staff permissions, never roles above the bot's own role)
- Stores its own data (cases, notes, reminders, giveaways) in `vylo_bot.db`

## 1. Create / reuse the bot application
1. https://discord.com/developers/applications -> your bot -> **Bot** tab
2. Turn ON **Server Members Intent** (needed to read members' roles)
3. Reset/copy the token (keep it secret)

## 2. Invite it with SAFE permissions
Use **OAuth2 -> URL Generator**: scopes `bot` + `applications.commands`.
Tick only these permissions:
View Channels, Send Messages, Embed Links, Add Reactions, Read Message History,
Manage Messages, Moderate Members, Kick Members, Ban Members, Manage Nicknames.
Add **Manage Roles** only if you want `/giverole` and `/takerole`.
Do **not** tick Administrator, Manage Channels or Manage Server. Without those the
bot physically cannot change your channel or server settings, even by mistake.

Make sure the bot's own role sits **above** the roles it should manage
(Creator, Esports Player, VYLO tiers...) and above the members it moderates.

## 3. Upload to Wispbyte
Upload all files in this folder (keep them together in the same folder).
- Start command: `python bot.py`
- Install packages: `pip install -r requirements.txt` (if Wispbyte doesn't do it automatically)
- Token: add an environment variable `DISCORD_TOKEN`, or copy `.env.example` to `.env`

## 4. Fill in `config.json`
- `guild_id`: your server ID (Discord -> Settings -> Advanced -> Developer Mode, then
  right-click the server -> Copy Server ID). Commands appear instantly once this is set.
- Role names are already filled in from your server. Emoji in role names are ignored.
  You can also put a role ID number instead of a name.
- `vylo.download_url`, `website_url`, `release_date`: fill when ready.
- After editing, run `/reload` in Discord (Owner and up) or restart the bot.

## 5. First-time setup in Discord
1. Run `/permissions` -> shows your rank and lists any role name in config that
   doesn't match a role in your server.
2. Run `/setchannel` for: logs, suggestions, reports, bugs, showcase, updates.
   Give the bot View Channel + Send Messages + Embed Links in each of those channels.
3. Run `/help` to see what you can use.

## Ranks
| Rank | Roles |
|---|---|
| Newcomer | Newcomer (or no role): read-only info commands |
| Member | Member, Verified Member |
| Support Team, Moderator, Head Moderator, Administrator, Co-Owner, Owner, Founder | Staff ladder, each rank includes everything below |
| Department managers | Creator, Event, Esports Manager (only their department's commands) |
| VYLO tiers | Lite < Studio < Private < Elite (perks like `/beta`) |

Rules: nobody can act on an equal or higher rank. Founder (and the server owner) can't be
warned/muted/kicked/banned by the bot. Mute limits: Support 1h, Moderator 7d, Head Mod+ 28d.
3 active warnings = automatic 1-hour mute.

## Commands
Run `/help` in Discord, it only shows commands you can actually use.

## Notes
- Pings (`ping: true` on /event, /giveaway, /postupdate, /announce) only work if the notification
  role is mentionable or the bot has Mention Everyone. The bot won't change that setting for you.
- Staff commands are blocked by code for people without the rank. To also hide them from the menu,
  use Server Settings -> Integrations -> this bot (manual, optional).
- Tickets, auto roles, welcome messages and anti-spam are not part of this bot, your existing
  bot keeps handling those.
