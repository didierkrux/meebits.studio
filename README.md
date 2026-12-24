# meebits.studio

The home page of Meebits Studio: browser projects starring Meebits. A plain static site (`index.html`,
`style.css`, images), no build step.

## Brand

Every project is a small world inside a cube of ice, and the page takes the colours of the one you look at: violet to
pink for Tower Monster, sky blue for Elliot, yellow for eli5. White and ink (`#1b1740`) carry the words. Titles are in
Unbounded, text in Figtree (both SIL Open Font License, `fonts/`). The mark is a plain ice cube seen from a corner, with
a Meebit's two eyes looking out (`cube.svg`, also the favicon). The share picture `og.jpg` (1200 x 630) and the app icon
`icon-180.png` are screenshots of `art/og.html` and `art/icon.html`; after changing `og.jpg`, raise the number after
`og.jpg?v=` in `index.html` so social networks fetch it again. The pictures for the X profile, `art/x-avatar.png` and
`art/x-cover.png` (kept clear at the bottom left, where X puts the avatar), come from the `.html` files beside them.

## The page

- `index.html`: all the words, in English and French (`data-en`, `data-fr`), one `.say` block per project.
- `page.js`: languages, scrolling and tabs. The three cubes sit one above the other and the page's scroll moves the
  camera down past them; when you stop between two, it finishes the move. The tabs, the "Next" arrow and the arrow keys
  go to the same places.
- On touch screens (`html.touch`) the body scrolls instead of the page and the phone itself stops on each project
  (scroll-snap): no script moves the page, and the browser's bars stay put. The band at the top has the same colour as
  `theme-color`, because some phone browsers keep the first colour they were given.
- `lib.js` (three.js, vendored in `vendor/three`, MIT): the pieces. `star()` loads a project's own Meebit
  (`models/<project>.glb`) and moves it by its joints; `iceCube()` is the cube; `placeTower()`, `placeClass()` and
  `placeEth()` are the worlds.
- `scene.js`: the cubes on the page and what you can do with them. Drag to spin, tap for snow, tap the star and it talks. Shake a cube hard, or tap it several times, and the ice cracks, then
  breaks: the star steps out and dances. Free all three for a snowstorm. On Android, shaking the phone works too.
- Tower Monster's garland and Christmas tree lights come out in December and January.
- `https://meebits.studio/#elliot` opens straight on a project.

Without WebGL 2, or if the 3D cannot start, the same words show as plain cards with the pictures in `games/`. People who
prefer less motion get still cubes. If a device draws slowly, the scene lowers its resolution by itself.

## Projects

| Project | Where it runs | Code |
|---|---|---|
| Tower Monster | https://tower.meebits.studio | [didierkrux/tower-monster](https://github.com/didierkrux/tower-monster) |
| Elliot (language lessons) | https://elliot.meebits.studio | [didierkrux/elliot-english-teacher](https://github.com/didierkrux/elliot-english-teacher) |
| eli5 (Ethereum, explained simply) | https://eli5.meebits.studio | [didierkrux/eli5](https://github.com/didierkrux/eli5) |

Each project has its own subdomain (`<project>.meebits.studio`), and this page only links to them. Tower Monster
is its own Vercel project. Elliot needs its own always-on server: see its README. To add a project:
add its `.say` block and its name in `#nav`, its colours at the top of `style.css`, its entry in `PROJECTS`
(`page.js`), its picture in `games/`, its Meebit in `models/`, and its world in `lib.js` and `PROJECTS` (`scene.js`).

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
