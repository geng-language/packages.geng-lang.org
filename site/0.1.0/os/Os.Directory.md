## Os.Directory  (os 0.1.0)

Builds for native only, because it names Os.File, Os.Internal.Row, Os.Path.

Directories: making them, reading what they hold, and removing them.

Each call is made in place, as [`Os.File`](Os.File)'s are, and takes the same
[`Permission`](Os.File#Permission).

```geng
create : Permission -> Path -> Task Error {}
```

Make a directory. The one it is in must be there, and nothing may be at
the path yet.

```geng
createAll : Permission -> Path -> Task Error {}
```

Make a directory and every directory on the way to it that is not there.
One that is there already is left as it is, so this succeeds when the whole
path is there. A file where a directory should be is an error.

```geng
createPrivate : Permission -> Path -> Task Error {}
```

Make a directory only its owner can list, enter or change, for what is
the user's own: `~/.ssh`, a program's directory of secrets. On Linux it is
made with mode 0700 whatever the umask; `create` makes one the umask leaves
open to others, usually 0755. On Windows a new directory takes its
permissions from the one it is in, which for anything under the user's
profile is the user alone, so this is `create` there. The one it is in must
be there, and nothing may be at the path yet.

```geng
list : Permission -> Path -> Task Error (Array { path : Path, kind : Kind })
```

What a directory holds, without `.` and `..`: each entry's path, which is
the directory's with the entry's name appended, and what it is. A link is a
`Link`, whatever it leads to.

The entries are in `Path`'s order, which for names in one directory is the
order of their bytes, so a listing is the same on every run.

```geng
remove : Permission -> Path -> Task Error {}
```

Remove a directory, which must be empty.

```geng
removeAll : Permission -> Path -> Task Error {}
```

Remove what is at a path, and when it is a directory, everything in it
first. A link is removed, and what it leads to is not. Nothing being there is
an error, `NotFound`.

What could be removed before a failure stays removed.

```geng
temporary : Task x Path
```

The directory temporary files go in. On Linux that is `TMPDIR` when it is
set, and `/tmp` when it is not.

```geng
makeTemporary : Permission -> String -> Task Error Path
```

Make a new, empty directory in [`temporary`](#temporary), named the prefix
and characters chosen so that it is new, and answer its path. Only the program's
user may enter it. A prefix holding a separator (`/`, and on Windows `\` and
`:`) fails with `InvalidPath`, since the directory would not be in
`temporary`.

```geng
makeTemporaryAsBytes : Permission -> Bytes -> Task Error Path
```

[`makeTemporary`](#makeTemporary), with the prefix given as its bytes.

## Watching

```geng
type Watcher
```

A directory being watched, until [`unwatch`](#unwatch).

```geng
type Change
    = Added Path
    | Removed Path
    | Changed Path
    | Lost
    | Gone
```

What changed in a watched directory. Each names the entry's path: the
directory's, with the entry's name appended, as [`list`](#list) names them.

  - `Added`: an entry was made, or moved in from elsewhere.
  - `Removed`: an entry was removed, or moved out.
  - `Changed`: an entry's contents or attributes changed. A file written in
    several pieces may say so once a piece.
  - `Lost`: the system dropped changes it could not keep up with, so what
    the program knows of the directory may be out of date; look again with
    [`list`](#list).
  - `Gone`: the directory itself was removed or moved away. Nothing more
    arrives, and the watcher has stopped.

A rename within the directory is a `Removed` of the old name and an `Added`
of the new one. A file replaced by moving another over it, as editors and
careful writers save, is an `Added` of its name; Windows also says the one
replaced was `Removed`, and Linux does not.

- implicit instances: Eq Change, Ord Change, Inspect Change

```geng
watch : Permission -> Path -> Source msg -> (Change -> msg) -> Task Error Watcher
```

Deliver each change in a directory into the source, made into a message,
until the watcher is stopped, the source is closed, or the directory is
`Gone`. Only the directory's own entries are watched, not those of the
directories in it.

It fails when the path is not a directory, or the system will not watch
it. On Linux it costs one inotify descriptor, which the scheduler waits on;
on Windows a handle on the directory and a read the system completes when
something changes.

- ownership: keeps `toMsg` after it returns
- ownership: may call `toMsg` more than once

```geng
unwatch : Watcher -> Task x {}
```

Stop a watcher. A change that arrived and was not yet delivered is
dropped. Stopping a watcher twice, or one that is `Gone`, is not an error.
