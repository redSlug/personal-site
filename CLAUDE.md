# Instructions for AI coding tools

## Images and media never go in this repo

All images, screenshots, videos and other media are hosted in the Cloudflare R2 bucket and linked by URL (`https://images.bradleydettmer.me/...`). Do not add them to `public/`, `src/assets/` or anywhere else in git, even temporarily or "just for the preview". The only exception is `public/favicon.svg`.

To add an image:

1. Upload it with the `r2-upload` skill (`.claude/skills/r2-upload/scripts/upload.sh <file> <folder>`). Use `blog` for blog images and `projects` for project images.
2. Use the public URL it prints in the markdown, for example `![caption](https://images.bradleydettmer.me/projects/name.png)` or `heroImage:` in a project's frontmatter.
3. Keep working copies outside the repo or in `tmp_pics/` (untracked), and never commit them.

## No pull requests

This project does not use pull requests. Never open one. Commit and push changes directly to `main`.
