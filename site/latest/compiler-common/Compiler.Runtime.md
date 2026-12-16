## Compiler.Runtime  (compiler-common 0.1.0)

Builds for every target.

The runtimes a package can declare, from the most general to the most particular.

    any ─┬─ browser
         ├─ node
         ├─ beam
         ├─ os ───┬─ linux
         │        ├─ darwin
         │        └─ windows
         └─ host

A package declares the most general runtime it works on, and a build is
compatible with it when the build's runtime is at or below that one. The
compiler builds for the runtimes [isBuilt](#isBuilt) says yes to. A package may
declare any of the nine.

```geng
type Runtime
    = Any
    | Browser
    | Node
    | Beam
    | Os
    | Linux
    | Darwin
    | Windows
    | Host
```

A runtime, as `geng.toml` names it.

- implicit instances: Eq Runtime, Ord Runtime, Inspect Runtime

```geng
parent : Runtime -> Maybe Runtime
```

The runtime directly above this one, and nothing above `any`.

```geng
isAtOrBelow : Runtime -> Runtime -> Bool
```

Whether a build for the first runtime can use a package declaring the
second: the second is the first or above it.

## Value conversion

```geng
toString : Runtime -> String
```

The name `geng.toml` writes.

```geng
fromString : String -> Maybe Runtime
```

The runtime a name names, the inverse of [toString](#toString).

```geng
fromPlatform : Platform -> Runtime
```

The runtime a platform is: `common` is `any`.

```geng
toPlatform : Runtime -> Maybe Platform
```

The platform the compiler builds a runtime as, if it builds for it.

`beam` is built as `node`, and so is `os`. In the backend a platform
decides one thing outside JavaScript's output, which `main` it accepts, and
`node`'s is `Task Never {}`, which is a BEAM program's `main` too, and a
native one's; `common` accepts none. Nothing of Node's reaches a `beam` or an
`os` build through it: the compiler's target check and `compiler-node`'s
`Compiler.Outline.runtimesFor` keep the `node` package out. The one place the
substitution shows is the `runtime` the backend is sent, which says `node` for
both, and nothing reads it.

`host` is its own platform: a library has no
`main`, as `common` has none, but its roots are the values its module exposes,
each held to what crosses to C, and the backend has to be told that.

`linux` and `windows` are built as `node` too, as `os` is; which of them a
build is for is the build's own input. `darwin` is not built.

```geng
isBuilt : Runtime -> Bool
```

Whether the compiler builds for a runtime.

```geng
built : Array Runtime
```

The runtimes the compiler builds for, in the order they are named to a
person: the ones [isBuilt](#isBuilt) says yes to.

```geng
builtNames : String
```

[built](#built) as a sentence names it, for the messages that refuse a
runtime: `any, browser, node, beam, os, linux, windows and host`.

## Targets

```geng
impliedTargets : Runtime -> Array String
```

The targets a package of this runtime is taken to serve when its
`geng.toml` declares no `target`: `any`
every one, `browser` and `node` `js` and `wasm`, `beam` `beam`, and `os`, the
operating systems under it and `host` `native`. A package whose externs serve
less must say so with `target`, so that a reader of its manifest is not told
`any` of a package only JavaScript can build.
