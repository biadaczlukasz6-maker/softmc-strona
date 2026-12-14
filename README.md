# SoftMC website

Separate static website for `softmc.pl`; it does not replace or modify the DystryktMC site.

## Contents

- `index.html` — landing page for Survival + Działki, Anarchia Practice, Duels and FFA.
- `regulamin.html` — matching rules page.
- `style.css`, `script.js` — responsive visual design and interactions.
- `assets/softmc-world.png` — custom generated hero background.
- `CNAME` — GitHub Pages custom-domain declaration for `softmc.pl`.

## Vishop

The main shop button links to `https://vishop.pl/shop/25803`. Mode-specific buttons use the links supplied for SoftMC:

- Survival + działki: `https://vishop.pl/shop/25803/server/24490`
- Anarchia Practice: `https://vishop.pl/shop/25803/server/30242`

## Minecraft status and DNS

The status pill checks `softmc.pl` through the public mcsrvstat.us API. For it to report online, the game's DNS records must resolve to the Minecraft host. The site domain uses GitHub Pages records, while Minecraft can use a separate `mc.softmc.pl` A record and `_minecraft._tcp.softmc.pl` SRV record. The SRV target and port must come from the Minecraft server host; do not point the web A records at the game server.

## Publishing

Publish this folder as its own GitHub Pages repository. Keep the existing DystryktMC repository and custom domain unchanged. Add GitHub Pages' current A/AAAA records for the apex domain and a `www` CNAME in home.pl, then enable HTTPS in the new repository's Pages settings. DNS records should be confirmed against GitHub Pages' current documentation before they are changed.
