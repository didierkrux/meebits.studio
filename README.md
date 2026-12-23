# meebits.studio

The home page of Meebits Studio: browser projects starring Meebits. A plain static site (`index.html`,
`style.css`, images), no build step.

## Brand

The studio's mark is a plain ice cube seen from a corner, with a Meebit's two eyes looking out (`cube.svg`, also the favicon): every project comes "fresh out of the ice". Deep navy, ice blues and white frost, with amber for what you press; titles in Bungee (SIL Open Font License, `fonts/`). The cube at the top of the page is plain CSS 3D and turns towards the pointer; project cards are frosted and thaw on hover. The share picture `og.jpg` is a 1200 x 630 screenshot of `art/og.html`.

## The 3D scene

`scene.js` (three.js, vendored in `vendor/three`, MIT) draws a block of ice holding the star of one project: the
project's own Meebit model (`models/<project>.glb`), arms lowered from the T-pose. Drag the block to spin it; tap it to
break the ice, and the star hops free before the next project freezes in. The name and button beside it follow the
star. Behind the page, ice cubes drift up and move away from the pointer. A project joins the rotation with
`data-star="<name>"` on its card and a model of that name. Without WebGL the drawn CSS cube stays (`star.png` inside),
and people who prefer less motion get no drifting and no automatic rotation.

## Projects

| Project | Where it runs | Code |
|---|---|---|
| Tower Monster | https://tower.meebits.studio | [didierkrux/tower-monster](https://github.com/didierkrux/tower-monster) |
| Elliot (language lessons) | https://elliot.meebits.studio | [didierkrux/elliot-english-teacher](https://github.com/didierkrux/elliot-english-teacher) |
| eli5 (Ethereum, explained simply) | https://eli5.meebits.studio | [didierkrux/eli5](https://github.com/didierkrux/eli5) |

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
