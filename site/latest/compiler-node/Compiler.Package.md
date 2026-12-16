## Compiler.Package  (compiler-node 0.1.0)

Builds for js, wasm only, because it names FileSystem, FileSystem.Path, Internal.Host, WebStream.

A module for loading and saving the outline and source code of
packages (projects whose `geng.toml` has a `[package]` table).

```geng
type alias Package =
    { outline : PkgOutline, sources : Dict String String }
```

The [outline](Compiler.Outline) and source files of a package.

## Load from file system

```geng
loadFromPath : Permission -> Path -> Task LoadFromPathError Package
```

Loads an entire package from disk. The provided `Path` needs to point to the root
directory of the package (the directory containing `geng.toml`).

For `core`, and a package with externs, the sources might include JavaScript files.

```geng
loadFromPathIn : Maybe SemanticVersionRange -> Permission -> Path -> Task LoadFromPathError Package
```

[loadFromPath](#loadFromPath) for a workspace's member, which takes the
workspace's `geng` range when its manifest names none.

```geng
type LoadFromPathError
    = FromPathOutlineFileSystemError Error
    | FromPathOutlineInvalidToml String
    | FromPathOutlineIsApp
    | FromPathFindSourcesError FindSourceFilesError
```

The types of errors that can happen as you load a package from
the file system.

## Bundles

A package bundle is a whole package, its outline and its source files, as
JSON compressed with gzip. These functions read and write one.

```geng
loadFromStream : Readable Bytes -> Task LoadFromStreamError Package
```

This reads a package off a `WebStream.Readable`.

This gives you some flexibility as to how the package bundle is retrieved.
You can get them from `FileSystem` and `HttpClient`.

```geng
type LoadFromStreamError
    = FromStreamStreamError Error
    | FromStreamInvalidJson Error
```

The sort of errors that can occur when reading a bundle off a `WebStream.Readable`.

- implicit instances: Eq LoadFromStreamError, Ord LoadFromStreamError, Inspect LoadFromStreamError

```geng
saveToStream : Package -> Writable Bytes -> Task Error {}
```

Save a package to a `WebStream.Writable`.

You'll have to create the stream yourself using `FileSystem`, `HttpClient` or some
other module.

The package will be encoded to JSON and compressed with gzip.
