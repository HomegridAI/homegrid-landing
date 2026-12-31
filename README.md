<div align="center">

<a href="https://hg.n8.wtf"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/hero-dark.png"><img src=".github/readme/hero-light.png" width="100%" alt="HomeGrid, private beta. Your own computer, running your home. Calendar, reminders and lists on any screen, and AI agents that ask you before they act. Beside it: HomeGrid on a wide screen and on a phone."></picture></a>

<br><br>

<a href="https://github.com/HomegridAI/hgcode"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/install-dark.png"><img src=".github/readme/install-light.png" width="260" alt="Install"></picture></a>

<b><a href="https://hg.n8.wtf">See the page</a></b> &nbsp;·&nbsp; <b><a href="https://hg.n8.wtf/map/">How it works</a></b> &nbsp;·&nbsp; <b><a href="#three-steps">Three steps</a></b> &nbsp;·&nbsp; <b><a href="#what-you-need">What you need</a></b> &nbsp;·&nbsp; <b><a href="#this-repository">This repository</a></b>

</div>

HomeGrid is a home server you run yourself: the day's calendar, reminders and lists on any screen, and AI agents that ask you before they act.

> [!NOTE]
> **Invite-only beta.** Only this page is public. The Install button leads to a private repository: GitHub shows "not found" until you are signed in with the invited account. To ask for access, talk to the person who told you about it.

## What it does

<table>
<tr>
<td width="50%" valign="top">
<h3>The day, on the screens you have</h3>
<p>Calendar, reminders, to-do lists and the meal plan, in a web browser. Lights and plugs too, with Home Assistant, which is optional.</p>
</td>
<td width="50%" valign="top">
<h3>Agents that ask first</h3>
<p>Agents on your computers can write to each other through HomeGrid. When one needs your decision, the question appears on your screen and you answer with a tap.</p>
</td>
</tr>
<tr>
<td align="center"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/home-dark.png"><img src=".github/readme/home-light.png" width="320" alt="Home screen on a phone with one thing that needs you and four tasks, such as returning library books."></picture></td>
<td align="center"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/ask-dark.png"><img src=".github/readme/ask-light.png" width="320" alt="A question from the agent called photos: I found 214 duplicate photos. May I move them to a folder called Duplicates? Buttons: Yes, move them. No, leave them. Other."></picture></td>
</tr>
</table>

**[See how it works, in four everyday moments](https://hg.n8.wtf/map/)**

<sub>The screens are from the app. Sam, the plans and the messages are made up.</sub>

## Three steps

<table>
<tr>
<td width="122" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/1-dark.png"><img src=".github/readme/1-light.png" width="96" alt="1"></picture></td>
<td valign="top"><h3>Install hgcode</h3><p>Fork <a href="https://github.com/HomegridAI/hgcode">hgcode</a>, clone your fork and run one install command. hgcode is the agent program that sets up everything else.</p></td>
</tr>
<tr>
<td valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/2-dark.png"><img src=".github/readme/2-light.png" width="96" alt="2"></picture></td>
<td valign="top"><h3>Set up your server</h3><p>Fork <a href="https://github.com/HomegridAI/homegrid">HomeGrid</a>, start hgcode in that folder and paste the setup prompt. Your agent checks the computer, asks before every install and brings HomeGrid up with Docker. You type passwords and codes yourself.</p></td>
</tr>
<tr>
<td valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/3-dark.png"><img src=".github/readme/3-light.png" width="96" alt="3"></picture></td>
<td valign="top"><h3>Make it yours</h3><p>Change what you like in your fork. Send back what would help others.</p></td>
</tr>
</table>

Optional add-ons, such as the [screen on and off helper](https://github.com/HomegridAI/homegrid-screens), are separate repositories you can add later.

## Better with every install

<picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/better-dark.png"><img src=".github/readme/better-light.png" width="100%" alt="A step fails. Your agent repairs it for everyone. It finds the cause and fixes it in your fork. It proves the fix with tests and pictures, before and after. You read it and say yes. The owner merges it, and the next person gets the better step."></picture>

Nobody can push to the HomeGrid repositories but the owner. Every change arrives as a pull request from a fork, and one made by an agent is tagged **hgcode-direct**. New features come the same way: finished, tested and with pictures. [AGENTS.md](AGENTS.md) tells the agents how.

## What you need

- An invitation and a GitHub account.
- Git, the GitHub CLI and Node.js 20 or newer, for hgcode.
- A computer that can stay on, with macOS, Windows or Linux, and Docker.
- For the agent: Claude Code with your own account, or a model on your own computer.
- To reach it away from home: Tailscale, with an account.

## Know before you ask

- It is a beta. The Docker setup is new, and you should expect rough edges.
- It is private and not open source. You may use and change it at home, not sell it or pass it on.
- At home it speaks plain HTTP. Keep it on networks you trust, and never open a port in your router for it.
- There is no warranty. Keep backups.

---

## This repository

It holds the page at **[hg.n8.wtf](https://hg.n8.wtf)**, its second page [hg.n8.wtf/map](https://hg.n8.wtf/map/), and nothing else: plain HTML, its own pictures and one font. No scripts, cookies, trackers or build step.

| Where | What it is |
|---|---|
| [`site/`](site) | Everything that is published. The page is `site/index.html`, how it works is `site/map/index.html` |
| [`Caddyfile`](Caddyfile) | How the page is served, with its security headers |
| [`deploy.sh`](deploy.sh) | Puts `site/` on the server and checks that the page is the new one |
| [`tools/readme/`](tools/readme) | Draws the pictures you see above, light and dark |
| [`AGENTS.md`](AGENTS.md) | How an agent finds, proves and offers a change |

**Look at it.** Run `python3 -m http.server -d site 8000` and open `http://localhost:8000`.

**Change it.** Fork it, make one change, prove it with pictures before and after, and send a pull request. [CONTRIBUTING.md](CONTRIBUTING.md) has the steps. No commit may carry an AI co-author line, such as `Co-Authored-By: Claude`.

**Publish it.** The owner does this; the server keeps the version from before, and the script says how to go back.

```sh
LANDING_SSH=user@server LANDING_URL=https://hg.n8.wtf sh deploy.sh
```

**Redraw the pictures** after the page or the app changed: `sh tools/readme/build.sh` (needs Chrome).

**Rules for the page.** The Install button opens the hgcode repository. Pictures show invented people and plans only. Say only what works, and change this README with the page.

<sub>All rights reserved; you may fork this repository to propose a change. See [LICENSE.md](LICENSE.md). The Geist font has its [own licence](site/font/LICENSE.txt).</sub>
