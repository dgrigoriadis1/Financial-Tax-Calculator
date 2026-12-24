# Video Shotcraft in Anna (read this first)

Source: https://github.com/Vincentwei1021/video-shotcraft, commit 91678a4 (Dec 23, 2026), Apache License 2.0 (see `LICENSE`). Dimitri picked it on Dec 24, 2026 for the stack ads (Instagram, TikTok, Shorts) and the MVP videos.

## What was copied, and what was changed
- Copied as text: `SKILL.md`, `references/` (shot cards and workflow notes) and `template/TEMPLATE.md` as `TEMPLATE.md`. The skill is written mostly in Chinese; follow it as written.
- Left out on purpose: `references/publish-upload-post.md` (posts to social accounts through a paid API) and `references/jianying-export.md` (a Chinese desktop editor). The demos, gallery, template code and audio stay in the source repo.
- Nothing from this skill runs inside the Anna app or its `package.json`.

## Where the video work runs
- The Video team clones the source at the commit above into its own workspace (`/mnt/project-files/anna-video/`), and installs Remotion and the template's packages there. Dimitri said yes to that install on Dec 24, 2026.
- Shot cards in `references/shots/` name a demo file under `demos/` in that clone; read the demo there.

## Anna's rules win where they differ
- Use the "guided free creation" mode's checkpoints with the Video team's own brief, not the Ink Press template's look.
- Frames come from real Anna screens and copy only. Every figure shown follows CLAUDE.md (official source and date).
- Zero AI-slop tolerance: `.claude/skills/unslop/references/signs-20.md` applies to every frame, caption and transition. No glows, no mono labels, no numbered captions, Manrope only.
- The stack is the focal point of every ad; the phone is not centred (Dimitri, Dec 23, 2026).
- Music: only the bundled Mixkit tracks in the source's `assets/audio/bgm/` (Mixkit free licence), and check each track's licence page before an ad goes out. `bgm-tech-house.mp3` has no traceable source, so don't use it.
- Sound effects: Dimitri said yes on Dec 24, 2026. Use Mixkit's free sound effects (https://mixkit.co/free-sound-effects/, Sound Effects Free License: allowed in online ads and social video, no account). List each effect's name and page in the video's credits file. Keep the sound files in the Video workspace, never in this repo (the licence bars passing them on as raw files or in a template). Freesound is not used: it needs an account and a private key that agents can't handle.
- Never publish, upload or schedule a post anywhere, and don't submit to the author's showcase. Rendered files go to Dimitri for review.
- Remotion's licence: free for individuals and companies of up to 3 people. If Anna grows past that, a company licence is needed: tell Dimitri before then.
