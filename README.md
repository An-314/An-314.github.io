# Ji’an Liu · AnZreww

[Home](https://an-314.github.io/) · [Research](https://an-314.github.io/research.html) · [Notes](https://an-314.github.io/notes.html) · [Work](https://an-314.github.io/work.html) · [About](https://an-314.github.io/about.html)

This repository contains my English and Chinese personal website. Open `index.html` directly, or run a local web server to try continuous navigation between pages.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Visit [localhost](http://127.0.0.1:8000/). The site is static. Article pages, search data, the RSS feed and the sitemap are included. Older blog links still work.

## Publishing

Pushes to `main` publish the website through [GitHub Pages](.github/workflows/pages.yml). The publishing workflow packages the HTML, stylesheets, XML feeds, search index, scripts and local assets. No Jekyll build is needed.

## Credits

The [previous theme’s license](LICENSE) is preserved with the repository history. See the credits for [the terrain and map data](assets/atlas/sources.txt) and [institutional marks](assets/institutions/sources.txt). Institutional marks belong to their respective organizations.
