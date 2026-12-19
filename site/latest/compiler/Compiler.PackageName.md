## Compiler.PackageName  (compiler 0.1.0)

Builds for every target.

Functions for working with package identifiers.

```geng
type PackageName
```

A package is identified by where it lives: a URL path, which is the host and
then the path to the package within its repository.

    github.com/gilramir/geng-diff
    gitlab.com/acme/tooling/argparse
    git.corp.example/team/pkg.git/sub

The exception is the standard library, whose packages have no host because the
toolchain distributes them: `core`, `os`, `test` and the rest are a single path
element.

A package below its repository's root has as many parts as
its path does, so the identifier is one string.

- derived: Eq PackageName

```geng
example : PackageName
```

An example package identifier. Useful for tests.

## Constructors

```geng
fromString : String -> Maybe PackageName
```

Attempt to convert a `String` into [PackageName](#PackageName).

It is a standard package's name, which is one element of lower-case ASCII
letters, digits and `-`, neither beginning nor ending with `-`; or a host and
one or more path elements. The host is lower case,
has a dot in it and neither begins nor ends with a dot or a hyphen. A path
element is ASCII letters, digits, `.`, `_`, `-` and `~`, is not empty and neither
begins nor ends with a dot, so `.` and `..` are not elements. That is Go's
module path rule; the `~` is SourceHut's, as in `git.sr.ht/~someone/tools`.
There is no scheme and no trailing slash.

```geng
jsonDecoder : Decoder PackageName
```

A JSON decoder for [PackageName](#PackageName)

## Prefixes

```geng
isPrefix : String -> Bool
```

Whether a string can name a set of identifiers by their beginning: a host,
then none or more path elements, as a `[sources]` key does. `git.corp.example`
and `github.com/geng-language` are prefixes, and so is every identifier but
`core`. A trailing slash is the caller's to remove.

```geng
hasPrefix : String -> PackageName -> Bool
```

Whether an identifier begins with a prefix, a whole path element at a time:
`github.com/x/y` has `github.com/x` and itself, and not `github.com/x/`'s
neighbour `github.com/xy`.

```geng
dropPrefix : String -> PackageName -> Maybe String
```

The path elements an identifier has past a prefix, joined by `/`, and empty
when the prefix is the whole identifier. `Nothing` when it does not have the
prefix.

## Conversions

```geng
toString : PackageName -> String
```

Turn [PackageName](#PackageName) into a `String`.

```geng
toJson : PackageName -> Value
```

Turn [PackageName](#PackageName) into `Json`.

```geng
toFileName : PackageName -> String
```

The identifier as one file name, for a directory or a bundle named after the
package.

Each path element is escaped as Geng's generated names escape it: `_` is
`_u`, `.` is `_d`, `-` is `_h` and `~` is `_t`. The escaped elements are joined by `-`, which
none of them contains, so two identifiers never share a file name.
`github.com/gilramir/geng-diff` is `github_dcom-gilramir-geng_hdiff`, and an
escaped name has no `__` in it, which leaves that free to separate a version.

```geng
escapePath : String -> String
```

[toFileName](#toFileName) for a string that is a prefix of identifiers
rather than one, such as a repository root.

## Queries

```geng
isCore : PackageName -> Bool
```

Whether this is `core`, which every project has and no manifest lists.

```geng
isStandard : PackageName -> Bool
```

Whether this names a standard package, which comes with the toolchain and
which no manifest lists.

## Common package names

```geng
core : PackageName
```

`core`

```geng
browser : PackageName
```

`browser`

```geng
node : PackageName
```

`node`
