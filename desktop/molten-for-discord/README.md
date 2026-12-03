<div align="center">

<img src="../../assets/icons/molten-for-discord.png" alt="Molten for Discord icon" width="112">

<img src="images/banner.svg" alt="Molten for Discord: Molten glass for Discord." width="100%">

[![Install](https://img.shields.io/badge/Install-v1.0.16-5865f2?style=for-the-badge)](https://raw.githubusercontent.com/JigglyPug/glassware/main/desktop/molten-for-discord/molten-for-discord.user.js) [![Website](https://img.shields.io/badge/Website-product%20page-222?style=for-the-badge)](https://jigglypug.github.io/glassware/desktop/molten-for-discord/)

![Runs on](https://img.shields.io/badge/runs%20on-discord.com-555?style=flat-square) ![Platform](https://img.shields.io/badge/platform-Desktop-555?style=flat-square)

<img src="images/main-cut.webp" alt="Molten for Discord in light and dark" width="620">

</div>

Molten for Discord puts a lava-lamp background made from what you're looking at behind frosted-glass panes, and keeps your favorite channels one point away on the lava button.

## Features

- **Lava from what you're looking at**: The background comes from the image, video or stream in the middle of the chat, or the profile you open. With nothing on screen it takes the server's icon colors, or Discord purple.
- **Glass over the lava**: The server list, channels, chat and member list turn to frosted glass, with Calm, User and Crazy profiles that each keep their own look.
- **Favorites on the lava button**: Point at the lava button and your favorite channels, threads and DMs drip down from it. Reorder them, color them by server and see Recent in the panel.
- **Saved messages and reminders**: Point at a message and click its lava drop to save it to a folder of your own, or to be reminded later, with a note saying why. Reminders you missed while Discord was closed show up when it opens. Anything you remove waits in the trash for 30 days, and done reminders stay there crossed off.
- **Reminders on your phone**: Paste a channel webhook once and every reminder shows up there as you set it, so the channel is your list on your phone. When one goes off while Discord is open on your computer, it's posted again with a notification. Changes are kept up to date, and done and cancelled ones get struck through. The webhook's address stays on your computer and is never shown again.
- **Your activity, at a glance**: Where your Discord time goes as a cluster of bubbles, one per server or DM: point at one and it swells, click it to go there. Daily time, messages and busy hours sit beside it, compared with your own history, and none of it leaves your browser.
- **Voice in the lava**: In a call, the lava takes the avatar of whoever is talking.
- **Mentions and keywords that glow**: Messages that mention you, or use words you pick, get a lava glow instead of a flat bar, with lava blobs around them if you like.
- **Colors from the art**: The title bar and the video seek bar take their color from the lava. When nothing on screen gives a color, Prism takes the title bar back.
- **Screenshot safe and privacy blur**: Hide your own name and avatar, and blur images, DMs, server icons or whole channels until you point at them.
- **Easy on your GPU**: The lava pauses while you scroll and when Discord isn't the active window, and calms down during calls and streams.

## A closer look

<table>
<tr><td align="center" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="images/lava-light.webp"><img src="images/lava.webp" width="400"></picture><br><sub><b>Lava</b></sub></td><td align="center" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="images/favorites-light.webp"><img src="images/favorites.webp" width="400"></picture><br><sub><b>Favorites</b></sub></td></tr>
<tr><td align="center" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="images/quick-favorites-light.webp"><img src="images/quick-favorites.webp" width="400"></picture><br><sub><b>Favorites on hover</b></sub></td><td align="center" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="images/messages-light.webp"><img src="images/messages.webp" width="400"></picture><br><sub><b>Saved messages</b></sub></td></tr>
<tr><td align="center" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="images/reminders-light.webp"><img src="images/reminders.webp" width="400"></picture><br><sub><b>Reminders</b></sub></td><td align="center" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="images/trash-light.webp"><img src="images/trash.webp" width="400"></picture><br><sub><b>Trash</b></sub></td></tr>
<tr><td align="center" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="images/activity-light.webp"><img src="images/activity.webp" width="400"></picture><br><sub><b>Activity</b></sub></td><td align="center" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="images/privacy-light.webp"><img src="images/privacy.webp" width="400"></picture><br><sub><b>Privacy</b></sub></td></tr>
</table>

## What's new

- **1.0.16** (2026-12-02): Your reminders channel is your list. A reminder is posted there the moment you set it, quietly (no notification), with a countdown Discord keeps current, and the post is edited when you change its note or time or snooze it. Connecting the webhook posts the ones you already have. When a reminder goes off, its quiet post is replaced by one at the bottom that notifies your phone. One that came due while Discord was closed is marked missed, without a notification. Done and cancelled ones are struck through as before.
- **1.0.15** (2026-12-02): A reminder is posted to your webhook before its pop-up shows, so a pop-up that can't appear never holds the post back. Reminders on your phone says how the last post went ("Last posted: Raid night · Today 5:02 PM", or why it didn't), and what keeps posts from going out: a Discord tab still running an older version, or a browser that puts tabs to sleep, with where to turn that off for Discord in Edge and Chrome.
- **1.0.14** (2026-12-02): Reminders on your phone. In Favorites > Reminders, paste a channel webhook once: reminders that go off while Discord is open on your computer are posted to that channel too, as Molten Reminders, so your phone gets them even when you've walked away. The post has your note, the message, where it is, when it was due and a link that jumps to it, and it never pings anyone. Done, Snooze, Cancel and a new time all edit that post: it goes grey and struck through, saying what happened. Restore a reminder and its post comes back. The webhook's address is checked with Discord, stays in Tampermonkey on this computer, and is never shown again: not in the panel, the export or the layout report. Remove forgets it. Copy name and Download icon help you set up the webhook in Discord, and a preview shows what a post looks like. Send a test posts one.

[Every change](CHANGES.md)
