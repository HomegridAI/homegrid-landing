# HomeGrid landing page

The page at https://hg.n8.wtf: plain HTML, own pictures and one own font. No scripts, no trackers, no build step.

| Folder or file | What it is |
|---|---|
| `site/` | Everything that is published. The page is `site/index.html` |
| `Caddyfile` | How the page is served, with its security headers |
| `deploy.sh` | Puts `site/` on the server and checks that the page is the new one |

## Look at it

Open `site/index.html` in a browser.

## Publish

```sh
LANDING_SSH=user@server LANDING_URL=https://hg.n8.wtf sh deploy.sh
```

The server keeps the version from before in `backup/`. The script says how to go back.

## Rules

- The Install button opens https://github.com/HomegridAI/hgcode.
- Pictures show invented people and plans only.
- Say only what works. Update the page when the install steps change.
- No commit may carry an AI co-author line, such as `Co-Authored-By: Claude`.
