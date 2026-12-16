## Compiler.Paths  (compiler-node 0.1.0)

Builds for js, wasm only, because it names FileSystem, FileSystem.Path, Internal.Host, Node.

Paths commonly used by the compiler.

```geng
projectRoot : Permission -> Task Error Path
```

Search the filesystem for the root of a Geng project, starting with the current working
directory and moving up towards the filesystem root.

```geng
projectOutline : Permission -> Task Error Path
```

Similar to [projectRoot](#projectRoot), but returns the `Path` to the `geng.toml` file of a project.

```geng
type CacheRoot
```

A system specific `Path` to a directory where it's common to cache things. The compiler
will use this path to store package sources and the backend binary.

```geng
cacheRoot : Platform -> Dict String String -> Path -> SemanticVersion -> CacheRoot
```

Construct a [CacheRoot](#CacheRoot) using the current `Platform`, environment variables,
the user's home directory and the current compiler version: `GENG_HOME` when it
is set, otherwise the platform's cache directory and `geng`, and in it the
version. The compiler's front end hands its backend the same home, so everything the compiler caches is in one place.

```geng
cacheHome : CacheRoot -> Path
```

The directory the [CacheRoot](#CacheRoot) is in: the compiler's home, which
holds a directory per version and one per compiler build.

```geng
cacheRootToPath : CacheRoot -> Path
```

Convert the [CacheRoot](#CacheRoot) to a `Path`.

```geng
backendBinary : Platform -> CacheRoot -> Path
```

The `Path` where we'll store the backend binary.

```geng
packageSources : CacheRoot -> Path
```

The `Path` where the compiler keeps the package sources it fetches.

```geng
exists : Permission -> Path -> Task x Bool
```

Checks to see if the given `Path` points to a real file.
