# Credits for media Anna shows

Linked from `docs/SOURCES.md`. Every photo, clip or sound Anna ships is listed here with its licence page and the date
that page was checked. The footer carries a short credit line ("Background footage: Pexels", English and French).

## Opening background footage (added Dec 22, 2026)

The first screen's background loops (`web/public/opening/`, wired in `web/lib/opening/footage.ts`) were cut by the
Video thread from three Pexels clips, sound removed. Both loops (upright 720 x 1280 for phones and an iPad upright,
wide 1280 x 720 for the computer hero) use the same three clips, about 2.8 s each, with hard cuts.

Licence: Pexels licence, https://www.pexels.com/license/ (checked Dec 22, 2026). Free to use, no attribution required;
credited anyway. Pexels gives no model releases, so nothing on the page may suggest that anyone in the clips uses or
endorses Anna: the footage stays faded behind the logo, the phone and the words, and the footer says plainly that the
people shown are not connected to Anna.

| Clip | Pexels id | Page | Checked |
| --- | --- | --- | --- |
| Paying with a credit card | 8421355 | https://www.pexels.com/video/8421355/ | Dec 22, 2026 |
| Women walking with shopping bags | 8345809 | https://www.pexels.com/video/8345809/ | Dec 22, 2026 |
| Friends under string lights | 7645744 | https://www.pexels.com/video/7645744/ | Dec 22, 2026 |

| File | Size | Use |
| --- | --- | --- |
| `opening-loop-phone-portrait-720x1280.mp4` | 8.4 s, 1.2 MB | Phone opening, behind the phone and logo |
| `opening-loop-wide-1280x720.mp4` | 8.4 s, 1.2 MB | Computer hero and an iPad sideways |
| `opening-poster-phone-portrait-720x1280.jpg` | 104 KB | First frame, upright: shown first, and alone under Reduce motion or data saver |
| `opening-poster-wide-1280x720.jpg` | 124 KB | First frame, wide: the same |

## Look backgrounds (`web/public/looks/`)

From the design pack (`anna-design/generator/motifs.py`), Dec 22, 2026. The main looks' motifs are drawn in code by
the design team (SVG, no outside source). The fun looks' backgrounds are paintings the design thread made with
ElevenLabs image generation (gpt-image-2.5-sunburst) on Dec 19 and 20, 2026, then faded (colour pulled back, low
opacity, edges dissolving into the page) with `fade.py`. They were made on ElevenLabs' free plan: before Anna goes
public, the team checks ElevenLabs' terms for that plan's use rights, or remakes them on a plan whose terms allow it.

| File | Look | Made |
| --- | --- | --- |
| `glass.svg`, `ice.svg`, `liquid.svg`, `night.svg`, `ember.svg` | Stack Glass, Stack Ice, Stack Liquid, Stack Night, Stack Ember | Drawn in code (design team) |
| `paint-transit.webp` | Montreal Transit | ElevenLabs, Dec 19, 2026, faded to 24% |
| `paint-matchday.webp` | Matchday | ElevenLabs, Dec 19, 2026, faded to 12% |
| `paint-arcade.webp` | Arcade | ElevenLabs, Dec 20, 2026, faded to 13% |
| `paint-skyline.webp` | Downtown Skyscraper | ElevenLabs, Dec 19, 2026, faded to 25% |
| `paint-hockey.webp` | Hockey Rink | ElevenLabs, Dec 21, 2026, faded to 26% |
| `paint-library.webp` | Library | ElevenLabs, Dec 21, 2026, faded to 20% |
| `paint-spree.webp` | Shopping Spree | ElevenLabs, Dec 21, 2026, faded to 24% |
| `paint-cabane.webp` | Sugar Shack | ElevenLabs, Dec 22, 2026 |
| `garden.svg` | Garden | Drawn in code (design team); a painting can replace it |

