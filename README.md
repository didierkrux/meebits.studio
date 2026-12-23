# meebits.studio

The home page of Meebits Studio: browser projects starring Meebits. A plain static site (`index.html`,
`style.css`, images), no build step. It wears the look of Tower Monster's interface (same colours, block shading and title font, Bungee, under the SIL Open Font License in `fonts/`).

## Projects

| Project | Where it runs | Code |
|---|---|---|
| Tower Monster | https://tower.meebits.studio | [didierkrux/tower-monster](https://github.com/didierkrux/tower-monster) |
| Elliot (language lessons) | https://elliot.meebits.studio | [didierkrux/elliot-english-teacher](https://github.com/didierkrux/elliot-english-teacher) |

Each project has its own subdomain (`<project>.meebits.studio`), and this page only links to them. Tower Monster
is its own Vercel project. Elliot needs its own always-on server: see its README. To add a project: add a card in `index.html` and its picture in `games/`.

## Hosting on Vercel

1. Vercel: **Add New → Project**, import this repository. Framework preset: **Other**, no build command,
   output directory: the repository root. Deploy.
2. In this project: **Settings → Domains**, add `meebits.studio` (and `www.meebits.studio`, redirected to it).
3. In the Tower Monster project: **Settings → Domains**, add `tower.meebits.studio`.
4. At the registrar of `meebits.studio`, add the DNS records Vercel shows for each domain (an `A` record
   for the root, `CNAME` records to `cname.vercel-dns.com` for `www` and `tower`), or move the domain's
   nameservers to Vercel.

## Rights

Meebits models and artwork belong to their holders under the
[Meebits NFT License Terms](https://meebits.com/legal/license): fan-made, noncommercial use only.
