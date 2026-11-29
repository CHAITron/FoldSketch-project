# FoldSketch project page

Static page for **FoldSketch: Drawings That Unfold When Folded**, in the layout of the
[Nerfies](https://github.com/nerfies/nerfies.github.io) template, with four sheets you fold yourself with a slider.

## Publish on GitHub Pages

1. Push the contents of this folder to the root of the repository `chaitron/FoldSketch-project`.
2. On GitHub: **Settings > Pages > Build and deployment > Deploy from a branch**, branch `main`, folder `/ (root)`.
3. The page appears at https://chaitron.github.io/FoldSketch-project/ after a minute or two.

Link previews (og:url, og:image, twitter:image) already point to that address. If the repository gets another
name, change them in `index.html`.

`.nojekyll` makes GitHub Pages serve the files as they are.

## Before you publish

Search `index.html` for `TODO`:

- authors and affiliations
- links of the Paper, arXiv and Code buttons
- the BibTeX entry

## What is in here

| Path | What |
|---|---|
| `index.html` | the page |
| `static/css/bulma.min.css` | Bulma 0.9.4 (MIT) |
| `static/css/index.css` | page styles |
| `static/js/index.js` | fold sliders, video controls, tabs, BibTeX copy |
| `static/videos/foldsketch.mp4` | the 72 s video, autoplays muted and loops |
| `static/images/` | figures (WebP), photos, poster, social preview, favicons, paper texture |

The four sheets under **Try it yourself!** are inline SVG strokes in `index.html` (the `sk-*` groups at the top of
the body). Each is drawn twice, on the half that stays and on the flap, and the flap turns about the crease in 3D.

## Fonts

Titles use Google Sans and the body Noto Sans, loaded from Google Fonts as in Nerfies. The handwritten text
(prompts, *Try it yourself!*, Flat and Fold) is Ink Free Bold, as in the paper's figures. Ink Free is a Microsoft font
whose licence does not allow it to be redistributed, so the page carries no font file: each of those strings is
embedded as SVG outlines. Do not add `Inkfree.ttf` to the repository.

## Licence

The template is CC BY-SA 4.0 (Nerfies). Bulma is MIT. The icons on the Paper and Code buttons are GitHub Octicons (MIT).
