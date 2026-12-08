# HOP-Bot

![HOP-Bot Banner](./assets/banner.png)


<p align="center">
  <strong>A Powerful Discord Server Management Bot</strong>
  <br>
  Arabic & English Support · Discord.js v14 · MongoDB Atlas
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18%2B-green" />
  <img src="https://img.shields.io/badge/discord.js-v14-blue" />
  <img src="https://img.shields.io/badge/Database-MongoDB-green" />
  <img src="https://img.shields.io/badge/Languages-Arabic%20%7C%20English-orange" />
</p>

---

## Overview

**HOP-Bot** is a feature-rich Discord management bot designed to simplify server administration, moderation, support, and community management.

Built with **Discord.js v14**, HOP-Bot combines a unified command system, advanced ticket management, moderation tools, automated logging, giveaways, protection systems, and cloud-based data storage.

The bot supports both Arabic and English and provides multiple ways to interact with its commands.

## Features

| Feature | Description |
|---|---|
| 🎫 Ticket System | Advanced tickets with staff claiming, transcripts, and ratings |
| 🛡️ Moderation | Ban, kick, timeout, warnings, and member management |
| 📋 Logging | Centralized server event logging with audit log tracking |
| 🎉 Giveaways | Persistent giveaways with winner selection and rerolls |
| ⚙️ Permissions | Custom command permissions and role restrictions |
| 🌐 Localization | Arabic and English server language support |
| 💬 Auto Reply | Configurable automatic responses |
| 👋 Welcome System | Automated member welcome messages and roles |
| 💡 Suggestions | Interactive suggestions with voting |
| ⭐ Staff Ratings | Member feedback and staff rating statistics |
| 🔒 Protection | Server protection and security systems |
| 💤 AFK System | Server-specific AFK status and duration tracking |
| 📦 Cloud Database | MongoDB Atlas integration |

## Screenshots

<!-- Add real Discord screenshots here when available. -->

### Help Menu
<!-- ![Help Menu](./docs/images/help-menu.png) -->

### Ticket System
<!-- ![Ticket System](./docs/images/tickets.png) -->

### Moderation & Cases
<!-- ![Moderation](./docs/images/moderation.png) -->

### Logging System
<!-- ![Logging](./docs/images/logs.png) -->

### Giveaways
<!-- ![Giveaways](./docs/images/giveaways.png) -->

## Command System

HOP-Bot uses a unified command architecture.

Commands can be executed through three methods:

- **Slash Commands:** `/ban`, `/help`, `/ticket-setup`
- **Prefix Commands:** `h!ban`, `h!help`, `h!ticket-setup`
- **Custom Aliases:** Server-specific shortcuts.

Example:

```bash
h!shortcut add ban حظر
h!perms allow ban @Moderator
h!lang en
```

All commands share the same core logic and permission handling wherever supported.

### Help Command

```bash
h!help
h!help ban
h!help tickets
```

The interactive help system includes categories, navigation, command descriptions, usage information, and permission visibility.

## Main Systems

### 1. Ticket Management

- Interactive ticket panels.
- Ticket claiming and staff assignment.
- Add or remove members.
- Rename tickets.
- Close, reopen, and delete tickets.
- Automatic transcript storage.
- Private customer rating requests.
- Staff rating statistics.
- Encrypted ticket identifiers.

### 2. Moderation & Cases

- Ban and unban members.
- Kick members.
- Timeout management.
- Warning and case management.
- Warning expiration.
- Case information, editing, and deletion.
- Original message references and evidence tracking.

### 3. Logging System

Centralized logging for server events, including:

- Message deletion and editing.
- Bulk message deletion.
- Member joins and leaves.
- Role changes.
- Channel creation, deletion, and updates.
- Bans, unbans, kicks, and timeouts.
- Voice activity.
- Moderation actions.

The system can identify the responsible user through Discord's Audit Log when available.

### 4. Giveaways

- Start and manage giveaways.
- Multiple winners.
- Automatic expiration.
- Winner rerolls.
- Persistent giveaway data across restarts.

### 5. Permission Management

Server administrators can configure:

- Allowed roles.
- Denied roles.
- Disabled commands.
- Custom command permissions.
- Server-specific command shortcuts.

### 6. Localization

HOP-Bot supports Arabic and English.

```bash
h!lang ar
h!lang en
```

Command descriptions and dashboard-ready localization resources are organized in:

```text
locales/
├── ar.json
└── en.json
```

The dashboard itself is not currently implemented.

## Architecture

The project uses a modular architecture designed to keep command logic, event handling, configuration, and database operations organized.

```text
HOP-Bot/
│
├── commands/          # Unified commands
├── core/              # Core systems and shared logic
├── config/            # Configuration and emojis
├── db/                # Database abstraction
├── events/            # Discord events
├── handlers/          # Legacy system handlers
├── locales/           # Arabic and English translations
├── scripts/           # Migration and maintenance scripts
├── slashcommand27/    # Legacy slash commands
├── Json-db/           # Local JSON database fallback
│
├── index.js           # Application entry point
├── package.json
├── .env.example
└── README.md
```

### Core Components

| Directory | Responsibility |
|---|---|
| `commands/` | Unified prefix and slash commands |
| `core/` | Shared logic, permissions, tickets, cases, and other systems |
| `config/` | Environment configuration and emoji definitions |
| `db/` | Database access and abstraction |
| `events/` | Discord event listeners |
| `handlers/` | Existing system handlers |
| `locales/` | Localization resources |
| `scripts/` | Database migration and maintenance |
| `slashcommand27/` | Legacy command compatibility |
| `Json-db/` | Local database fallback |

## Database & Cloud Storage

HOP-Bot supports **MongoDB Atlas** for cloud-based persistent storage.

The database layer supports MongoDB and local JSON storage.

### Automatic Migration

When MongoDB is enabled for the first time, the bot can automatically migrate existing `Json-db/` data.

The migration process is designed to avoid overwriting existing cloud data on subsequent startup operations.

Test the migration first:

```bash
node scripts/migrate-to-mongo.js --dry-run
```

Disable automatic migration:

```env
AUTO_MIGRATE=false
```

Keep local JSON files:

```env
KEEP_LOCAL=true
```

MongoDB is recommended for hosted deployments.

## Installation

### Requirements

- Node.js
- npm
- A Discord Application and Bot Token
- MongoDB Atlas (recommended)

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd HOP-Bot
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and configure the required values.

```env
DISCORD_TOKEN=YOUR_BOT_TOKEN
OWNER_ID=YOUR_DISCORD_ID

MONGODB_URI=YOUR_MONGODB_CONNECTION_STRING
MONGODB_DB=hopbot

PREFIX=h!
```

Optional Cloudinary configuration:

```env
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Never publish your `.env` file or expose your private credentials.

### 4. Start the Bot

```bash
npm start
```

## Discord Configuration

Enable the following privileged intents in the Discord Developer Portal:

- Server Members Intent
- Message Content Intent

Other required intents depend on the enabled bot systems.

### Bot Permissions

The bot uses Discord permissions according to its enabled functionality.

Important permissions include:

- View Channels
- Send Messages
- Embed Links
- Attach Files
- Read Message History
- Manage Channels
- Manage Roles
- Manage Messages
- Manage Nicknames
- Kick Members
- Ban Members
- Moderate Members
- View Audit Log

**Administrator permission is not required.**

Make sure the bot's role is positioned above the roles it needs to manage.

## Testing

Run the project's test suite:

```bash
npm test
```

Tests are designed to use temporary data directories without modifying the original project database.

## Security & Privacy

- Sensitive credentials are stored in environment variables.
- Database access is handled through the database layer.
- Ticket identifiers use cryptographic mechanisms.
- Permission checks protect administrative commands.
- The bot does not automatically generate server invitation links.

See:

- `PRIVACY.md`
- `TERMS.md`

## Roadmap

- [x] Unified command architecture.
- [x] Prefix and slash command support.
- [x] Arabic and English localization resources.
- [x] MongoDB cloud storage.
- [x] Ticket management and staff ratings.
- [x] Moderation and case management.
- [x] Centralized logging.
- [x] Giveaway management.
- [x] Legacy command compatibility.
- [ ] Further system reviews and improvements.
- [ ] Complete dashboard development.
- [ ] Advanced server configuration dashboard.

## Project Status

HOP-Bot is actively developed, with ongoing improvements to its systems, architecture, and command functionality.

Some legacy commands are still being migrated into the unified command structure.

The web dashboard is planned for a future development phase.

---



<p align="center">
  <strong>HOP-Bot</strong>
  <br>
  Built for Discord Communities.
  <br><br>
  © HOP-Bot — All Rights Reserved.
</p>
