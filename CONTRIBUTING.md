# The pilot programme

You are one of a few invited testers. You help most by letting your agent repair what does not work and send the repair back.

This text is the same in all three HomeGrid repositories: [hgcode](https://github.com/HomegridAI/hgcode), [homegrid](https://github.com/HomegridAI/homegrid) and [homegrid-screens](https://github.com/HomegridAI/homegrid-screens). Your right to use the code, and what happens to what you send back, are in `LICENSE.md`, which is the same in all three. Everyone invited can read the issues and pull requests in them.

Where this text says `REPO`, use the name of the repository you are working in.

## How it gets better

HomeGrid improves through the agents that use it. When a step does not work for you, your agent finds out why, fixes it, proves the fix, and offers it back as a pull request, after you said yes. The next tester then gets the better step. [AGENTS.md](AGENTS.md) in each repository tells agents how; you can simply say:

> Read AGENTS.md. This did not work: (what happened). Find the cause, fix it in my fork, prove it, and show me the pull request before you send it.

You have view-only access to the HomegridAI repositories. Nobody but the owner can change them directly; everything arrives as a pull request.

## What to send

| You have | Send |
|---|---|
| An install step that failed, and a fix | A pull request, kind `install-fix`, with a note in `docs/install-fixes/` that says why |
| A repair in the program | A pull request, kind `fix`, with a test |
| A new feature, **finished and tested** | A pull request, kind `feature`, with tests, documentation and pictures |
| A problem you could not solve | An issue |
| An idea without code | Build it in your fork first. There is no wish list |
| A security problem | Not here: see [docs/SECURITY.md](https://github.com/HomegridAI/homegrid/blob/main/docs/SECURITY.md) |

## Send a pull request

1. Fork the repository (once) and clone your fork.
2. Bring your fork up to date: `gh repo sync YOUR-NAME/REPO`, then `git pull` on your `main`.
3. Make a branch: `git switch -c hgcode/short-name`. One change per branch.
4. Make the change and prove it: before and after, a new test for program code, all tests, and pictures of anything people see. "Tested means" in AGENTS.md is the standard for everybody.
5. Check it: `node tools/check-private.mjs`, and `node .github/scripts/check-pr.mjs --body pr.md` for the text.
6. Push the branch to your fork and open the pull request. Agents start the title with `[hgcode]`; it is then tagged **hgcode-direct**.

A check reads the text and the list of files, adds the tags, and says what is missing. Some checks wait until the owner starts them.

## What gets merged

The owner reads every change, decides, and may change your work before or after merging it. A change has a good chance when it helps people other than you, does one thing, brings its proof, is written in plain words, and leaves **the bones** as they are: the list in AGENTS.md of what carries the application. A change to a bone needs the owner's agreement before you build it: ask in an issue.

Changes that only fit your own home can stay in your fork.

## Never in a commit

- Passwords, PINs, setup codes, keys or tokens
- Real names, e-mail addresses, street addresses, places or company names
- Your computers' names, network addresses or Tailscale names
- Photos, screenshots, logs, databases or backups from your home
- An AI co-author line, such as `Co-Authored-By: Claude`. See the next section.

In examples use invented values: `sam`, `studio-mac`, `192.0.2.10`.

The check catches some of this, not all of it. Read your own diff before you push. A commit that was pushed stays in history even after a later commit removes the text: if a secret got in, change the secret and tell the owner.

## No AI co-author lines

**No commit may carry an AI co-author trailer**, such as `Co-Authored-By: Claude`. A check on pull requests refuses it, and such a pull request is not merged.

Claude Code adds one unless you turn it off. Put this in `~/.claude/settings.json` (on Windows `%USERPROFILE%\.claude\settings.json`). If the file has settings already, add only the `attribution` part.

```json
{
  "attribution": {
    "commit": "",
    "pr": "",
    "sessionUrl": false
  }
}
```

The older setting `includeCoAuthoredBy` is deprecated; use `attribution` ([Claude Code settings reference](https://code.claude.com/docs/en/settings-reference#attribution)). Check before you push with `git log -3`. To remove the line from your last commit: `git commit --amend`.
