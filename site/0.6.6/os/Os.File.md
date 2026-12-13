## Os.File  (os 0.1.0)

Builds for native only, because it names Os.Internal.Row, Os.Path.

Files, by their path and through a handle.

Each call on a file is made in place: while the platform reads a regular file,
nothing else in the program runs. For a file on a local disk that is well under
a millisecond; a whole file of a hundred megabytes not yet in memory takes tens
of them. A read or a write on a pipe to a child waits instead, and the rest of
the program runs meanwhile.

Every call that touches the file system takes a [`Permission`](#Permission),
which only the application can get. The same one serves
[`Os.Directory`](Os.Directory).

```geng
type Permission
```

The right to read and change files and directories.

```geng
initialize : Task x Permission
```

The `Permission`. Only the application may call this, not a package it
depends on, as `FileSystem.initialize` on `node`.

## Whole files

```geng
readFile : Permission -> Path -> Task Error Bytes
```

Everything a file holds.

A path that is not a file on a disk, a FIFO, a device or a socket, is read
through a handle, as [`read`](#read) reads one, so that waiting for it does
not hold the rest of the program; and it fails past 2^31 - 1 bytes, as a
file that large does before it is read.

```geng
writeFile : Permission -> Bytes -> Path -> Task Error {}
```

Make a file hold these bytes and nothing else, making it if there is none.

```geng
appendFile : Permission -> Bytes -> Path -> Task Error {}
```

Add these bytes to the end of a file, making it if there is none.

```geng
copy : Permission -> { from : Path, to : Path } -> Task Error {}
```

Make `to` hold what `from` holds, making it if there is none. A file that
is made has `from`'s permissions. The error is about whichever of the two the
platform could not read or write.

```geng
move : Permission -> { from : Path, to : Path } -> Task Error {}
```

Give a file or a directory another path, replacing a file already there.
The platform does not say which path a failure was about, and the error names
`from`, but for a `to` that cannot be a path (a NUL in its bytes, or on Windows
bytes that are not WTF-8), which it names.

Both paths must be on one file system, as they are for a file moved within a
directory; a move to another one fails with the kind `Other`.

```geng
remove : Permission -> Path -> Task Error {}
```

Remove a file, or a link without what it leads to. A directory is
[`Os.Directory.remove`](Os.Directory#remove)'s.

```geng
exists : Permission -> Path -> Task Error Bool
```

Whether there is anything at a path, following links.

`False` when nothing is there, and also when a directory on the way is a file,
since nothing can be there either. Any other failure, such as a directory on
the way that cannot be searched, is an error, since the answer is not known.

```geng
realPath : Permission -> Path -> Task Error Path
```

The absolute path a path leads to, with every link, `.` and `..` resolved.
The file must exist.

## Metadata

```geng
type alias Metadata =
    { kind : Kind, size : Int64, modified : Posix, accessed : Posix }
```

What a file is, how many bytes it holds, and when it was last changed and
last read, to the millisecond. A directory's size is the platform's.

```geng
type Kind
    = File
    | Directory
    | Link
    | Other
```

What is at a path. `Other` is what the platform has besides, such as a
device or a pipe.

- implicit instances: Eq Kind, Ord Kind, Inspect Kind

```geng
metadata : Permission -> Path -> Task Error Metadata
```

A file's metadata, following links: what one leads to, never `Link`.

```geng
linkMetadata : Permission -> Path -> Task Error Metadata
```

A file's metadata, and a link's own where the path is a link.

```geng
setTimes : Permission -> { modified : Maybe Posix, accessed : Maybe Posix } -> Path -> Task Error {}
```

Set when a file was last changed and last read, to the millisecond,
following links. A time given as `Nothing` is left as it is, so a file can keep
the time it was changed elsewhere and still show when it was read here:

    File.setTimes fs { modified = Just m.modified, accessed = Nothing } path

On Linux it is `utimensat`'s, on Windows `SetFileTime`'s, where a directory
can be given too. Windows has no time before 1601, and refuses one with
`Other`.

## Handles

A handle is an open file, or a pipe to a child, read and written in pieces. [`withHandle`](#withHandle)
closes it however the task that uses it ends, and is the way to use one; a
handle [`open`](#open) gave is the program's to [`close`](#close).

```geng
type alias Handle =
    Handle
```

An open file, or a pipe to a child that [`Os.Process`](Os.Process) started.
It is not a number the platform gave, and after [`close`](#close) every call on
it fails, whatever the program opens next.

```geng
type Access
    = ForRead
    | ForWrite Creation
    | ForReadAndWrite Creation
```

What a handle may do: read, write, or both, and for writing, what to do
about a file that is there or is not.

- implicit instances: Eq Access, Ord Access, Inspect Access

```geng
type Creation
    = ExpectExisting
    | CreateIfMissing
    | CreateOrEmpty
    | ExpectMissing
```

For a handle that writes: whether the file must be there, is made if it is
not, is made or emptied, or must not be there yet. A file that is made can be
read and written by everyone the platform's defaults allow.

- implicit instances: Eq Creation, Ord Creation, Inspect Creation

```geng
open : Permission -> Access -> Path -> Task Error Handle
```

Open a file. A handle this gives is open until [`close`](#close) closes it,
whatever the program does meanwhile; [`withHandle`](#withHandle) is the way to
make sure it does.

On Windows a named pipe (`\\.\pipe\…`) is opened so that its server can
tell who this program's user is but cannot act as that user: Windows' own
default would let it. Whoever made the pipe can still read what is written
to it, so check [`owner`](#owner) before trusting a pipe.

```geng
withHandle : Permission -> Access -> Path -> (Handle -> Task Error a) -> Task Error a
```

Open a file, use the handle, and close it, whether the use succeeded or
failed: a program that fails in the middle of a file does not leave it open. A
failure to close it is not reported.

- ownership: keeps `use` after it returns
- ownership: may call `use` more than once

```geng
read : Handle -> Task Error Bytes
```

The next piece of the file, from where the handle is, and moves the handle
past it. A piece is at most 65,536 bytes, and there are none at the end.

On a pipe, the next piece is what the child has written since, waiting until it
writes something or closes its end, which is the end. The rest of the program
runs meanwhile.

A read that loses a [`Task.race`](Task#race) loses nothing: if it had already
taken a piece when the race was decided, the handle keeps the piece, and the
next read answers it. A read that has taken a piece has won the race: the
other tasks are cancelled then, and the race waits for the read's task to
finish. So racing a read against a timer, or against another read of the same
handle, gives every byte once and in order.

```geng
write : Bytes -> Handle -> Task Error {}
```

Write every byte at where the handle is, and move it past them.

On a pipe, this waits while the pipe is full, and the rest of the program runs
meanwhile. A pipe whose child has closed its end fails with `Other`.

```geng
writeSome : Bytes -> Handle -> Task Error Int
```

Write what the handle takes now, at where the handle is, and answer how
many bytes that was: all of them on a regular file, and on a pipe or a
terminal as many as fit, 0 when it is full.

It never waits, so it is not one to race. A loop that must keep reading
while a pipe is full keeps what is left, writes it again each turn, and races
[`writable`](#writable) beside its read. A pipe whose child has closed its
end fails with `Other`, unless some bytes went first, which it answers.

```geng
writable : Handle -> Task Error {}
```

Wait until the handle takes bytes again, and answer at once if it does
now. It takes nothing, so a race may cancel it and lose nothing: it is the
branch a loop races while [`writeSome`](#writeSome) has bytes left. It answers
too when the pipe has failed, which the next write says.

```geng
type Position
    = FromStart Int64
    | FromCurrent Int64
    | FromEnd Int64
```

Where [`seek`](#seek) moves a handle to: so many bytes from the start,
from where it is, or from the end.

- implicit instances: Eq Position, Ord Position, Inspect Position

```geng
seek : Position -> Handle -> Task Error Int64
```

Move the handle, and answer where it is now, counted from the start.
Moving past the end is allowed, and a write there leaves zeros between.

```geng
setLength : Int64 -> Handle -> Task Error {}
```

Make the file so many bytes long, cutting it or adding zeros. The handle
does not move.

```geng
tryLock : Handle -> Task Error Bool
```

Take an exclusive lock on the file a handle has open, without waiting:
`True` when it is taken, `False` when another handle, in this program or
another, holds one. The lock lasts until the handle is closed or the program
ends, however it ends, so a lock that can be taken says that whoever held it is
gone: a program can tell its own earlier runs that crashed from ones still
running.

On Linux it is `flock`'s, which only other locks heed. On Windows it is
`LockFileEx`'s, which also keeps other handles from reading or writing the
file, so take it on a file kept for the lock, not one with data in it.

```geng
handleMetadata : Handle -> Task Error Metadata
```

The metadata of the file a handle has open.

```geng
owner : Handle -> Task Error Owner
```

Who owns the file or pipe a handle has open. A pipe or a socket file anyone
can name is only as trustworthy as whoever made it: an agent's pipe that this
user did not make, or the system for a service, may be another account's,
waiting for a client to come to it. Asked of the open handle, so that what is
checked is what is read and written.

  - `ThisUser`: the program's user (on Linux its effective user).
  - `TheSystem`: Windows' LocalSystem, or root on Linux.
  - `Administrators`: Windows' Administrators group. Linux has none.
  - `AnotherAccount`: anyone else.

```geng
type Owner
    = ThisUser
    | TheSystem
    | Administrators
    | AnotherAccount
```

Whose a file or pipe is; see [`owner`](#owner).

- implicit instances: Eq Owner, Ord Owner, Inspect Owner

```geng
close : Handle -> Task Error {}
```

Close a handle. It is closed even when this fails, and a second close
fails.

## Standard input, output and error

The program's own, as handles, so that what it reads and writes there is bytes,
whatever their encoding. `Console` writes text to the same two outputs, and
since neither buffers, what the two write comes out in the order it was
written.

```geng
standardInput : Permission -> Task x Handle
```

The program's standard input. A read waits until there is something to
read, and the rest of the program runs meanwhile; at the end of the input it
answers no bytes.

On Windows, when standard input is a console, what is typed is read as
UTF-8 whatever the console's code page, a read answering a line as Windows'
console gives it, ending in `\r\n`, and a line that starts with Ctrl-Z
answering the end. A pipe or a file gives the bytes as they are, on every
platform.

[`close`](#close) gives up the handle and leaves the program's standard input
as it is, and so for the two below: a later call answers a new handle, and
`Console` goes on writing.

```geng
standardOutput : Permission -> Task x Handle
```

The program's standard output, where `Console.write` writes.

    File.standardOutput permission
        |> Task.andThen (File.write (Path.toBytes path))

On Windows, when standard output or error is a console, what is written to it
is read as UTF-8 and shown as written whatever the console's code page, a
byte that is not UTF-8 as `�`. A pipe or a file gets the bytes as they are, on
every platform.

```geng
standardError : Permission -> Task x Handle
```

The program's standard error, where `Console.writeErr` writes.
