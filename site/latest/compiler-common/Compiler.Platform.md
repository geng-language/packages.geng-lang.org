## Compiler.Platform  (compiler-common 0.1.0)

Builds for every target.

Functions for working with a project's target platform.

```geng
type Platform
    = Node
    | Browser
    | Common
    | Host
```

The platform the compiler's backend builds a program for. A package's
`geng.toml` names a [Runtime](Compiler.Runtime#Runtime), and
[toPlatform](Compiler.Runtime#toPlatform) gives the platform it is built as.

`Host` is a library a C, Go or Python program loads: an application with no `main`, whose exports are the values its module
exposes.

- implicit instances: Eq Platform, Ord Platform, Inspect Platform

```geng
isCompatible : Platform -> Platform -> Bool
```

Check if two [Platform](#Platform) values are compatible.

`Common` is compatible with all other platforms.

## Value conversion

```geng
toString : Platform -> String
```

Return the `String` representation for a [Platform](#Platform).

```geng
fromString : String -> Maybe Platform
```

The [Platform](#Platform) a string names, the inverse of [toString](#toString).

```geng
toJson : Platform -> Value
```

Convert a [Platform](#Platform) value to it's JSON representation.

```geng
jsonDecoder : Decoder Platform
```

JSON decoder for [Platform](#Platform).
