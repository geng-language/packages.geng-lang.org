## FileSystem.Path  (node 0.1.0)

Builds for js, wasm only.

A path represents the location of a file or directory in a filesystem.

```geng
type alias Path =
    { root : String, directory : Array String, filename : String, extension : String }
```

A cross-platform representation of a filesystem path.

If `root` is empty, it means that the path is relative to the working directory.
On posix-compatible systems (Linux, Mac...), the root value is "/" if not empty.
On Windows, the root refers to the specific disk that the path applies to.

`filename` (and `extension`) refers to the last part of a path. It can still
represent a directory.

## Constructors

```geng
empty : Path
```

The empty [Path](#Path). Normally treated as the current directory.

```geng
fromPosixString : String -> Path
```

Build a [Path](#Path) from a `String`. The `String` should represent a Posix-compatible path.

```geng
toPosixString : Path -> String
```

String representation of a [Path](#Path) for Posix systems.

```geng
fromWin32String : String -> Path
```

Build a [Path](#Path) from a `String`. The `String` should represent a Windows-compatible path.

```geng
toWin32String : Path -> String
```

`String` representation of a [Path](#Path) for Windows.

## Query

```geng
filenameWithExtension : Path -> String
```

Return the filename and file extension for a [Path](#Path).

    "/home/me/file.md"
        |> fromPosixString
        |> filenameWithExtension
        -- returns "file.md"

```geng
parentPath : Path -> Maybe Path
```

Return a [Path](#Path) that represents the directory which holds the given [Path](#Path)

    "/home/me/file.md"
        |> fromPosixString
        |> parentPath
        -- returns (Just "/home/me")

## Manipulation

```geng
append : Path -> Path -> Path
```

Join two paths by appending the first [Path](#Path) onto the second.

```geng
appendPosixString : String -> Path -> Path
```

Convenience function. Converts String with [fromPosixString](#fromPosixString) before appending.

```geng
appendWin32String : String -> Path -> Path
```

Convenience function. Converts String with [fromWin32String](#fromWin32String) before appending.

```geng
prepend : Path -> Path -> Path
```

Join two paths by prepending the first [Path](#Path) onto the second.

```geng
prependPosixString : String -> Path -> Path
```

Convenience function. Converts String with [fromPosixString](#fromPosixString) before prepending.

```geng
prependWin32String : String -> Path -> Path
```

Convenience function. Converts String with [fromWin32String](#fromWin32String) before prepending.

```geng
join : Array Path -> Path
```

Join all paths in an `Array`.
