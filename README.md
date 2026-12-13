# packages.geng-lang.org

The documentation of Geng's standard library, one tree per toolchain
release, served by GitHub Pages at https://packages.geng-lang.org.

- `site/<version>/` is every standard package's documentation for that
  release, made by `geng generate docs --html`. Every version stays.
- `site/latest/` is a copy of the newest, since Pages has no redirects.
- `site/index.html` lists the versions and sends a reader to `latest/`.

The pages are made in the geng-lang repository, which has the toolchain
and the standard packages:

    scripts/docs-site.py --publish ~/prj/packages.geng-lang.org

It builds every package into one tree, refuses if a link goes nowhere,
and puts the tree here. Commit what it changed; a push to `main` deploys
(`.github/workflows/deploy.yml`).

Committing the pages is for now (geng-lang `docs/releasing.md`,
Dnene167). Once a release of the toolchain can be fetched by the
workflow, only each package's `package.json` is committed and the deploy
renders the pages from them (Dnene156).

Other people's packages are not here: anyone documents their own with
the same command and publishes the pages where they like.
