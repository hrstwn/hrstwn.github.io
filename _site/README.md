# hrstwn.github.io

Install Ruby and header/build libraries (e.g. via apt: `sudo apt update && sudo apt install ruby-full build-essential zlib1g-dev`, or via `rbenv/mise` if you want to pin a specific Ruby version).

Install Bundler and project gems inside your freshly cloned repo:
``` bash
gem install bundler
bundle install
```

Test building/serving locally:
```bash
bundle exec jekyll serve
```

