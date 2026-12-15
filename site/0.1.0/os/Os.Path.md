## Os.Path  (os 0.1.0)

Builds for native only.

Where a file or a directory is, in the platform's own terms.

A `Path` is the bytes the platform names a file with. On Linux a file name is a
byte string with no encoding, so a path read from a directory listing is always
one that opens, whatever its bytes, and [`toBytes`](#toBytes) answers exactly
what [`fromBytes`](#fromBytes) was given. [`toString`](#toString) is for
printing.

Every function that takes or gives text has a form that takes or gives the
bytes instead, named `…AsBytes`, so that a program working in another
encoding, such as EUC-KR, never has to go through UTF-8.

Two paths are equal when they name the same file by their bytes: they are both
absolute or both relative, and have the same [`components`](#components).
Repeated separators, a `.` and a trailing separator do not change a path's
components, and `..` is one. Letters compare by their bytes, so on Linux `a`
and `A` are two paths. Paths are ordered absolute ones first, then component by
component, each by its bytes, so a directory sorts just before what it holds.

    Path.fromString "src//Main.geng" == Path.fromString "./src/Main.geng"
    Path.fromString "a/../b" /= Path.fromString "b"

**On Windows** a path is read in Windows' syntax, as Rust's `Path` reads it
there: `\` and `/` both separate components, and a path may start with a
prefix, a drive (`C:`), a UNC share (`\\server\share`), a device (`\\.\COM1`)
or a verbatim path (`\\?\C:\x`, in which only `\` separates and `.` is a name).
The prefix is part of the root, not a component, and two paths are equal only
when their prefixes are, a drive letter compared without its case. Everything
else is still compared by its bytes, so `a` and `A` are two paths there too,
though Windows' file systems usually take them for one. A path this module
writes uses `\`. The bytes are WTF-8, which is UTF-8 for every name that is
valid UTF-16.

`..` is not resolved, because that is not a question of text: when `a` is a
link to `x/y`, `a/..` is `x`, not the working directory.

Equal paths can still mean different things to the platform. When `link` is a
symbolic link to a directory, `link/` is the directory and `link` the link
itself, though the two paths are equal. [`toBytes`](#toBytes) keeps the
trailing separator, so the platform is handed what was written.

[`parent`](#parent) and [`append`](#append) keep the bytes they are given as
they were written, so the parent of `/usr//lib/x.so` is `/usr//lib`. A path
that [`withExtension`](#withExtension) or [`relativeTo`](#relativeTo) makes is
written plainly: its components joined by one separator, after one for the
root.

```geng
type Path
```

A path: whether it is absolute, its components, and the bytes it was made
from. It is bytes alone, whatever they are; text is only what
[`fromString`](#fromString) takes and [`toString`](#toString) gives.

- instance: Eq Path (Equal when the two name the same file by their bytes: both absolute or both
relative, the same prefix on Windows, and the same
[`components`](#components), as the module's overview describes.)
- instance: Ord Path (Absolute paths first, then by prefix, then component by component, each by
its bytes, so a directory sorts just before what it holds.)
- instance: Inspect Path (`Path "src/Main.geng"`: the path as text.)

## Bytes and text

```geng
fromString : String -> Path
```

A path from text, which is its UTF-8.

```geng
toString : Path -> String
```

A path as text, for printing. Bytes that are not UTF-8 become U+FFFD, so
two paths can print the same and be different, and a path made again from what
this answers may not be the one it was made from. [`toBytes`](#toBytes) is the
exact form.

```geng
fromBytes : Bytes -> Path
```

A path from its bytes, exactly.

```geng
toBytes : Path -> Bytes
```

The bytes a path is. This is what the platform is handed.

## What a path says

```geng
isAbsolute : Path -> Bool
```

Whether a path names the same place whatever the working directory is.

On Linux that is a path that starts at the root, `/`. On Windows it is one
with a prefix and a root, `C:\Users` or `\\server\share\x`, or one whose
prefix is not a drive, which always has one; `\Users` starts at the root of
the working directory's drive, and `C:Users` in the working directory of
drive `C:`, so neither is absolute.

```geng
components : Path -> Array Path
```

The names a path goes through, in order, each as a relative path of one
component. The root is not one of them, and on Windows neither is the prefix;
[`isAbsolute`](#isAbsolute) says whether there is one.

    Path.components (Path.fromString "/usr//lib/./x.so")
        -- [ "usr", "lib", "x.so" ]

```geng
filename : Path -> String
```

The last component, with its extension, as text. Empty when there is none,
as for `/`, and when the last component is `..`.

```geng
filenameAsBytes : Path -> Bytes
```

The last component's bytes, with its extension. Empty when
[`filename`](#filename) is.

```geng
extension : Path -> String
```

What follows the last `.` in the file name, as text. Empty when there is no
`.`, and when the only one starts the name, as in `.profile`.

    Path.extension (Path.fromString "a/b.tar.gz") == "gz"

```geng
extensionAsBytes : Path -> Bytes
```

The bytes after the last `.` in the file name. Empty when
[`extension`](#extension) is.

```geng
parent : Path -> Maybe Path
```

The path without its last component, or `Nothing` when it has none. The
parent of a relative path of one component is the empty path, which is the
working directory. It is the path's own bytes up to the end of the component
before the last, as written.

    Path.parent (Path.fromString "/usr/lib/") -- Just "/usr"
    Path.parent (Path.fromString "/usr") -- Just "/"
    Path.parent (Path.fromString "/") -- Nothing

## Other paths

```geng
append : Path -> Path -> Path
```

The first path inside the second, so that it reads in a pipeline:

    Path.fromString "/home/me" |> Path.append (Path.fromString "notes.txt")
        -- "/home/me/notes.txt"

The first path is always taken as relative to the second, so `append` never
discards its base: an absolute first path does not replace the second, as it
would in Rust or Python, and `node`'s `append` did not either. A path meant to
replace the base is used in its place. This is not a fence: the first path can
still name `..`.

The bytes are the second path's as written, a separator if it does not end in
one, and the first path's as written, less its root: the separators that make
it absolute, and on Windows its prefix.

```geng
withExtension : String -> Path -> Path
```

The path with its file name's extension replaced by this one, or removed by
`""`. A path with no file name is answered as it is.

    Path.withExtension "tmp" (Path.fromString "out/Main.js") -- "out/Main.tmp"

```geng
withExtensionAsBytes : Bytes -> Path -> Path
```

[`withExtension`](#withExtension), with the extension given as its bytes.

```geng
relativeTo : Path -> Path -> Maybe Path
```

The second path as seen from the first: what follows the first's
components, when it starts with all of them. `Nothing` when it does not, and
when the two have different roots: one absolute and the other not, or on
Windows two prefixes.

    Path.fromString "/src/Os/Path.geng"
        |> Path.relativeTo (Path.fromString "/src")
        -- Just "Os/Path.geng"

It compares components, as `==` does, and so does not resolve `..` either.
