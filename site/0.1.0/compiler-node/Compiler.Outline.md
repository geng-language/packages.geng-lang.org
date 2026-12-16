## Compiler.Outline  (compiler-node 0.1.0)

Builds for js, wasm only, because it names FileSystem, FileSystem.Path, Internal.Host.

Module for working with `geng.toml` files.

A project is a directory with a `geng.toml` in it, which is an application's or
a package's:

    [application]
    geng = "0.1.0 <= v"
    runtime = "node"

    [dependencies]
    "github.com/geng-language/argparse" = "0.1.0 <= v < 0.2.0"

The JSON the backend reads and a package bundle holds has a different shape.
No one writes it by hand. [toJson](#toJson) writes it and
[pkgJsonDecoder](#pkgJsonDecoder) reads it.

```geng
type Outline
    = App AppOutline
    | Pkg PkgOutline
```

A project's manifest, an application's or a package's.

```geng
type alias AppOutline =
    { runtime : Runtime, target : String, sourceDirectories : Array Path, erlangLibraries : Array Path, name : Maybe String, version : Maybe SemanticVersion, supervisor : Maybe String, pkgConfig : Array String, libraries : Array String, nativeFlags : NativeFlags, subsystem : String, gengVersion : SemanticVersionRange, allowNewer : Array PackageName, dependencies : Dict String SemanticVersionRange, sources : Dict String Source, fromWorkspace : Array String }
```

An application chooses what it is built for and with.

`gengVersion` is the range of compilers it builds with. `dependencies` are
ranges, as a package's are: the versions chosen are the lock file's business,
not the manifest's. `runtime` is one the compiler builds for and one its
`target` reaches ([runtimesFor](#runtimesFor)), and `target` is what it is
built for, `js` unless it says otherwise.

`erlangLibraries` is a `beam` application's `erlang-libraries`: directories
relative to the manifest, each holding OTP applications as `ERL_LIBS` has them
(`rebar3`'s `_build/default/lib`), for the Erlang libraries its `src/Ext`
modules use and that Geng does not fetch.
Only a `beam` application may have any.

`name` and `version` are a `beam` application's OTP identity: the
application's name, an Erlang atom that is also its directory and its `.app`
file's, and its version, which is the `.app`'s and a release's. A build without them names the application after its
output and gives it version 0.0.0; a release asks for both. `supervisor`
names the module whose `supervisor : Beam.Supervisor.Supervisor` is the
application's supervision tree, which the application starts.

`pkgConfig` is the `[native]` table's `pkg-config`: the `pkg-config` modules the
application's own `src/Ext/*.c` needs, as a package's is.
`libraries` is its `libraries`: system libraries its C calls that no
`pkg-config` module names, such as Windows' `gdi32`, each linked as
`-l<name>`. `subsystem` is `"console"` or `"gui"`: on
Windows a `gui` program is linked for the GUI subsystem, so that no console
opens beside it; elsewhere it is not read. `nativeFlags` is the
rest of the table, how its own C and C++ are compiled and linked
([NativeFlags](#NativeFlags)). Only a `native` application may have
any of them.

`allowNewer` is its `allow-newer`: the packages whose `geng` range's upper
bound the application overrules, because its author has checked that they
build with a later compiler than their authors said. A package's lower bound
still holds. Only an application may say it, since it is the one whose build
is tested.

```geng
appPlatform : AppOutline -> Platform
```

The platform the backend is told an application is: its runtime's, as
[Compiler.Runtime.toPlatform](Compiler.Runtime#toPlatform) gives it, which for
`beam`, `os` and the operating systems under it is `node`.

```geng
runtimesFor : String -> Array Runtime
```

The runtimes a target reaches. `wasm` reaches what `js` does, since `js`
externs serve `wasm` too. Of `native`'s runtimes, the compiler builds all
but `darwin` ([Compiler.Runtime.isBuilt](Compiler.Runtime#isBuilt)); `host` is
for a library.

```geng
type alias PkgOutline =
    { runtime : Runtime, target : Maybe PackageTarget, name : PackageName, summary : String, license : License, version : SemanticVersion, exposedModules : Exposed, pkgConfig : Array String, libraries : Array String, nativeFlags : NativeFlags, gengVersion : SemanticVersionRange, dependencies : Dict String SemanticVersionRange, sources : Dict String Source, testDependencies : Dict String SemanticVersionRange, testRuntimes : Array Runtime, versioned : Bool, fromWorkspace : Array String }
```

A package declares what it is and what it works with.

A package may have `[sources]` too. They apply when the package is the project
being built, and never when it is someone else's dependency.

Its `runtime` may be any runtime, including those the compiler does not build
for, which a build refuses when it needs the package. Its `target` is what it
declares, if it declares one; what its externs serve is derived by the backend
and checked against it.

`testDependencies` and `testRuntimes` are its `[test-dependencies]` and its
`[test]` table's `runtimes`: what only
`geng test` reads, building the modules in its `tests/` against the package.
A package that depends on this one never sees them.

`pkgConfig` is its `[native]` table's `pkg-config`: the `pkg-config` modules its
`src/Ext/*.c` needs. A native build compiles that C with their `--cflags` and
links their `--libs` after every object. `libraries` is the table's system
libraries, linked as `-l<name>` after them. `nativeFlags` is the rest of the
table ([NativeFlags](#NativeFlags)). A build for any other target
does not read any of them.

```geng
type Exposed
    = ExposedArray (Array ModuleName)
    | ExposedDict (Dict String (Array ModuleName))
```

Exposed modules in [PkgOutline](#PkgOutline). Modules that become available
when you're importing the package as a dependency.

- implicit instances: Eq Exposed, Inspect Exposed

```geng
type PackageTarget
    = AnyTarget
    | Targets (Array String)
```

A package's declared `target`: `"any"`, or the targets its externs serve,
such as `["js", "wasm"]`.

- implicit instances: Eq PackageTarget, Ord PackageTarget, Inspect PackageTarget

```geng
type Source
    = Rewrite String
    | Repository String
    | LocalPath Path
    | Commit { url : String, rev : String }
```

Where the packages under a prefix come from, instead of the git server the
identifier names. The key the source is filed under is an identifier, or a
prefix of some, and the longest key that is a prefix of an identifier is the one
that applies.

  - `Rewrite`: `"git.corp.example/" = "ssh://git@git.corp.example/"`. A key that
    ends in a slash says how to reach everything below it: the URL is the value
    followed by the rest of the repository's path. Where a repository ends is
    still found the usual way.
  - `Repository`: `"github.com/x/platforms" = "https://mirror.example/p.git"`.
    The key is where a repository ends, and the value is where to clone it from.
  - `LocalPath`: `"github.com/x/y" = { path = "../y" }`. A directory holds the
    package, or with a longer identifier the directory below it that the rest of
    the identifier names. The version is what its manifest says.
  - `Commit`: `"codeberg.org/x/toml" = { git = "https://…", rev = "3f2a…" }`. The
    key is a repository root, and every package in it is taken from that commit
    rather than from a tag.

- implicit instances: Eq Source, Ord Source, Inspect Source

```geng
fileName : String
```

`geng.toml`

```geng
defaultSummary : String
```

The default summary used when creating `geng.toml` using `geng init`.

## Read from disk

A workspace is a `geng.toml` with a
`[workspace]` table and no other but `[sources]`: the directories of its
members, the `geng` range a member that names none takes, and `[sources]` that
apply to every member. [readManifest](#readManifest) says which kind a file
is, and [readFromPathIn](#readFromPathIn) reads a member with the range it
inherits.

```geng
type alias WorkspaceOutline =
    { members : Array Path, gengVersion : SemanticVersionRange, sources : Dict String Source }
```

A workspace's manifest: its members'
directories, each relative to it and inside it; the `geng` range a member
that names none takes; and `[sources]` that apply to every member.

```geng
type Manifest
    = Project Outline
    | Workspace WorkspaceOutline
```

What a `geng.toml` is: a project's, an application or a package, or a
workspace's.

```geng
readManifest : Permission -> Path -> Task ReadFromPathError Manifest
```

Read a `geng.toml` that may be a workspace's. A member is read
here as any other project is, so one that names no `geng` is refused: read it
with [readFromPathIn](#readFromPathIn) once its workspace is known.

```geng
readFromPathIn : Maybe SemanticVersionRange -> Permission -> Path -> Task ReadFromPathError Outline
```

[readFromPath](#readFromPath) for a workspace's member, which takes the
workspace's `geng` range when it names none.

```geng
readFromPath : Permission -> Path -> Task ReadFromPathError Outline
```

Read the `Outline` located at the given `Path`, which names the `geng.toml`.

```geng
readFromString : String -> Result Error Outline
```

Read an `Outline` from the text of a `geng.toml`.

```geng
readSources : String -> Result Error (Dict String Source)
```

Read the `[sources]` of a file that has nothing else, which is what the
user's `config.toml` is: the same table applied to every build on the
machine.

```geng
type ReadFromPathError
    = FromPathFileSystemError Error
    | FromPathInvalidToml Error
```

The types of errors that can occur when reading an `Outline` from the filesystem.

```geng
readErrorToString : Error -> String
```

What was wrong with a `geng.toml`, as a line of text.

```geng
findSourceFiles : Permission -> Outline -> Path -> Task FindSourceFilesError (Array { path : Path, moduleName : ModuleName, source : String })
```

Find the source files of a given project.

When used on `core`, or a package with externs, this function can return JavaScript files.

```geng
type FindSourceFilesError
    = FileSystemError Error
    | FilePathInvalidModuleName { path : Path, inferredModuleName : String }
    | FileContentNotValidString Path
    | SourceLinkNotFollowed { link : Path, reason : String }
```

The types of errors  that can occur when retrieving the source code of a project.

## Write

```geng
toToml : Outline -> String
```

A new `geng.toml` for an outline, as `geng init` writes one. `[sources]` is
left out: a new project has none.

```geng
setDependency : String -> SemanticVersionRange -> String -> Result String String
```

Set one dependency's range in the text of a `geng.toml`, leaving everything
else in the file as it was written, comments included.

```geng
removeDependency : String -> String -> Result String String
```

Remove one dependency from the text of a `geng.toml`, leaving everything else
as it was written.

## JSON

```geng
pkgJsonDecoder : Decoder PkgOutline
```

JSON Decoder for the [PkgOutline](#PkgOutline) in a package bundle.

A bundle keeps neither a package's `target` nor its `[native]` table, and a
build never reads one: a dependency is read from its `geng.toml`.

```geng
toJson : Dict String SemanticVersion -> Outline -> Value
```

The outline as JSON, for the backend and for a package bundle.

The shape is the one the backend decodes, and no person reads it. An application's dependencies there are the versions
chosen for them, so the chosen versions are passed in: the ones the application
lists become `direct` and the rest `indirect`. A package's are its ranges, but
for one written `"workspace"`, which is the version chosen for it.

## A package's native build flags

```geng
type alias NativeFlags =
    { includeDirectories : Array Path, libraryDirectories : Array Path, cFlags : Array String, cxxFlags : Array String, linkFlags : Array String }
```

How a native build compiles and links a package's own C and C++, past
`pkg-config` and `libraries`: the `[native]`
table's `include-directories` and `library-directories`, relative to the
manifest, each passed as `-I` or `-L` with the package's directory in front;
and its `c-flags`, `cxx-flags` and `link-flags`, passed as they are, the
first two to its C and its C++ after every flag of the build's own, the last
to the link after every object. A package with any of them is compiled on its
own, as one with `pkg-config` modules is, so that its flags reach its C and
no one else's. Each value may name an environment variable as `${NAME}`,
which the compiler replaces when it builds; a directory that
begins with one may be outside the package.

```geng
noNativeFlags : NativeFlags
```

A `[native]` table with none of [NativeFlags](#NativeFlags)' keys.
