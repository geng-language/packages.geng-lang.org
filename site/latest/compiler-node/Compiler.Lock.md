## Compiler.Lock  (compiler-node 0.1.0)

Builds for js, wasm only, because it names FileSystem.Path.

`geng.lock`: the versions a project was built with, and where each came from.

    # Written by geng from geng.toml. ...
    lock-version = 1

    [[package]]
    name = "github.com/x/y"
    version = "1.2.0"
    repository = "github.com/x/y"
    commit = "5f0c…"

    [[package]]
    name = "github.com/geng-language/argparse"
    version = "0.1.0"
    path = "../argparse"

Versions are chosen from the manifests alone, by minimal version selection, so
the lock file does not decide anything. It is a record of the choice and the
witness to it. There is no registry to ask what a tag named when it was first
used, so the lock file keeps the commit, and a tag that names a different commit
later is refused rather than followed. It keeps the repository root too, so the
root is probed for once, when the package is added.

`[[package]]` is every package the project is built with. `[[read]]` is every
version whose manifest was read to choose them and that was not chosen, since
its requirements are part of the choice and its commit has to be witnessed as
much as a chosen one's.

```geng
type alias Lock =
    { packages : Array Entry, read : Array Entry }
```

The two lists a lock file holds, each in order of name and then version.

```geng
type alias Entry =
    { name : PackageName, version : SemanticVersion, origin : Origin }
```

One version of one package.

```geng
type Origin
    = Hosted { repository : String, commit : String }
    | Local Path
    | Pinned { repository : String, commit : String }
```

Where a version came from. `Hosted` is a repository and the commit its tag
named, `Local` a directory, relative to the project, that a `[sources]` path
entry named, and `Pinned` a repository and the commit a `[sources]` git entry
named, with no tag involved.

- implicit instances: Eq Origin, Ord Origin, Inspect Origin

```geng
fileName : String
```

`geng.lock`

```geng
empty : Lock
```

(no comment)

```geng
decode : String -> Result String Lock
```

Read a lock file's text.

```geng
encode : Lock -> String
```

A lock file's text. The same lock is always the same text: entries are
sorted, and nothing in it depends on when or where it was written.

```geng
find : PackageName -> SemanticVersion -> Lock -> Maybe Entry
```

The entry for one version of one package, looked for in both lists.
