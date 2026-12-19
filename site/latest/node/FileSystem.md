## FileSystem  (node 0.1.0)

Builds for js, wasm only, because it names FileSystem.Path, Internal.Host.

This module provides access to the file system. It allows you to read and write files, create directories and links etc.

```geng
type Permission
```

This value represents the permission to perform file system operations.

Only code you trust should have access to this value.

```geng
initialize : Task x Permission
```

Initialize the `FileSystem` subsystem, which gains you the permission to perform
file system operations.

Only the application may call this, not a package it depends on: a
package that needs the file system takes a `Permission` from its caller.

## Metadata

```geng
type alias Metadata =
    { entityType : EntityType, deviceID : Int, userID : Int, groupID : Int, byteSize : Int64, blockSize : Int, blocks : Int64, lastAccessed : Posix, lastModified : Posix, lastChanged : Posix, created : Posix }
```

Represents extra information about an entity in the file system.

`byteSize` and `blocks` are `Int64`: a file is allowed to be larger than 2 GB,
and the size, offset or position of something outside the process is an
`Int64`. `blockSize` is a device constant and stays an `Int`.

```geng
type EntityType
    = File
    | Directory
    | Socket
    | Symlink
    | Device
    | Pipe
```

The type of an entity in the file system.

- implicit instances: Eq EntityType, Ord EntityType, Inspect EntityType

```geng
metadata : Permission -> { resolveLink : Bool } -> Path -> Task Error Metadata
```

Return metadata for the entity represented by [Path](FileSystem.Path#Path).

If `resolveLink` is `False`, you will receive metadata for the link itself, not the entity
pointed at by the link.

```geng
type AccessPermission
    = Read
    | Write
    | Execute
```

Represents the permission to access an entity for a specific operation.

For example: if you, or your group, doesn't have the `Read` permission for a file,
you're not allowed to read from it.

- implicit instances: Eq AccessPermission, Ord AccessPermission, Inspect AccessPermission

```geng
checkAccess : Permission -> Array AccessPermission -> Path -> Task Error Path
```

Check if the user running this application has the given access permissions for the
entity represented by [Path](FileSystem.Path#Path).

Passing an empty `Array` will check that the entity exists.

```geng
changeAccess : Permission -> { owner : Array AccessPermission, group : Array AccessPermission, others : Array AccessPermission } -> Path -> Task Error Path
```

Change the access permissions for the entity's owner, group and everyone else.

```geng
accessPermissionsToInt : Array AccessPermission -> Int
```

The integer representation of a set of access permissions in a posix system.

    accessPermissionsToInt [ Read, Write ] == 6

```geng
changeOwner : Permission -> { userID : Int, groupID : Int, resolveLink : Bool } -> Path -> Task Error Path
```

Change the user and group that owns a file.

You'll need the ID of the owner and group to perform this operation.

If `resolveLink` is `False`, you're changing the owner of the link itself,
not the entity it points to.

```geng
changeTimes : Permission -> { lastAccessed : Posix, lastModified : Posix, resolveLink : Bool } -> Path -> Task Error Path
```

Change the registered time (down to the second) an entity was accessed and modified.

If `resolveLink` is `False`, you're changing the last access and modification time of the link itself,
not the entity it points to.

```geng
move : Permission -> Path -> Path -> Task Error Path
```

Move the entity represented by the last [Path](FileSystem.Path#Path), to the location
represented by the first [Path](FileSystem.Path#Path). This can also be used to rename an
entity.

```geng
realPath : Permission -> Path -> Task Error Path
```

If you have a [Path](FileSystem.Path#Path) that is relative to the current directory,
or points at a link, you can use this find the true [Path](FileSystem.Path#Path) of the
entity.

## Files

```geng
copyFile : Permission -> Path -> Path -> Task Error Path
```

Copy the file represented by the last [Path](FileSystem.Path#Path), to the location
represented by the first [Path](FileSystem.Path#Path).

```geng
appendToFile : Permission -> Bytes -> Path -> Task Error Path
```

Add `Bytes` to the end of a file.

```geng
readFile : Permission -> Path -> Task Error Bytes
```

Read the entire contents of a file.

Note: This will return the entire contents of a file at once. For very large
files this might cause you to run out of memory. In those cases you might want
to use [readFileStream](#readFileStream) instead.

```geng
type ReadFileStreamMode
    = Beginning
    | From Int
    | Between { start : Int, end : Int }
```

Specify where in a file you'll start streaming data from.

* `Beginning` reads ethe entire file
* `From` skips the associated number of bytes, then streams the rest of the file
* `Between` reads just the bytes between `start` and `end`, both of which are offsets from the beginning of the file.

- implicit instances: Eq ReadFileStreamMode, Ord ReadFileStreamMode, Inspect ReadFileStreamMode

```geng
readFileStream : Permission -> ReadFileStreamMode -> Path -> Task Error (Readable Bytes)
```

Read the contents of a file as a stream.

```geng
writeFile : Permission -> Bytes -> Path -> Task Error Path
```

Write the given `Bytes` into a file. The file will be created if it doesn't exist,
and overwritten if it does.

```geng
type WriteFileStreamMode
    = Replace
    | ReplaceFrom Int
    | Append
```

Specify how the streamed bytes will be entered into the file.

* `Replace` will delete all existing bytes in the file and add new bytes from the beginning.
* `ReplaceFrom` will keep the associated number of bytes already in the file, but replace everything after with the streamed data.
* `Append` will keep the contents of the file untouched, and add new data at the end.

- implicit instances: Eq WriteFileStreamMode, Ord WriteFileStreamMode, Inspect WriteFileStreamMode

```geng
writeFileStream : Permission -> WriteFileStreamMode -> Path -> Task Error (Writable Bytes)
```

Create a writable stream backed by a file.

```geng
truncateFile : Permission -> Int64 -> Path -> Task Error Path
```

Make sure the given file is of a specific length. If the file is smaller than
the given length, zeroes is added to the file until it is the correct length. If the file
is larger than the given length, the excess bytes are removed.

```geng
remove : Permission -> { recursive : Bool } -> Path -> Task Error Path
```

Remove the file or directory at the given path.

* `recursive` will delete a directory and everything in it.

## Directories

```geng
listDirectory : Permission -> Path -> Task Error (Array { path : Path, entityType : EntityType })
```

List the contents of a directory. The returned [Paths](FileSystem.Path#Path) are relative to
the directory being listed.

```geng
makeDirectory : Permission -> { recursive : Bool } -> Path -> Task Error Path
```

Create a new directory at the given [Path](FileSystem.Path#Path).

If `recursive` is `True`, then a directory will be created for every section of the
given [Path](FileSystem.Path#Path).

```geng
makeTempDirectory : Permission -> String -> Task Error Path
```

Create a directory, prefixed by a given name, that ends up in a section of the
file system reserved for temporary files. You're given the [Path](FileSystem.Path#Path)
to this new directory.

## Links

```geng
hardLink : Permission -> Path -> Path -> Task Error Path
```

Creates a hard link from the last [Path](FileSystem.Path#Path) to
the first.

A hard link is an alias for a specific location. The link has the same
ownership and access permissions, and it's impossible to tell which is
the "real" entity and which is the link.

```geng
softLink : Permission -> Path -> Path -> Task Error Path
```

Creates a soft link from the last [Path](FileSystem.Path#Path) to
the first.

A soft link, also known as a symoblic link or symlink, is a special file
that contains the path to some other location. Resolving a soft link will
redirect to this other location.

```geng
readLink : Permission -> Path -> Task Error Path
```

Returns the [Path](FileSystem.Path#Path) pointed to by a soft link.

```geng
unlink : Permission -> Path -> Task Error Path
```

Removes a link, hard or soft, from the file system. If the
[Path](FileSystem.Path#Path) refers to a file, the file is removed.

## Watch for changes

```geng
type WatchEvent
    = Changed (Maybe Path)
    | Moved (Maybe Path)
```

Represents a change within a watched directory.

* `Changed` means that the contents of a file has changed in some way.
* `Moved` means that an entity has been added or removed. A rename is usually two `Moved` events.

On most operating systems, each event will be associated with a [Path](FileSystem.Path#Path)
relative to the watched directory, but some operating systems will not provide that information.

- implicit instances: Eq WatchEvent, Ord WatchEvent, Inspect WatchEvent

```geng
type Watcher
```

A running watch, which delivers events until it is [unwatched](#unwatch).

```geng
watch : Permission -> Source msg -> (WatchEvent -> msg) -> Path -> Task Error Watcher
```

Deliver every change within the directory represented by the given
[Path](FileSystem.Path#Path) into a [`Source`](Source#Source), each one made a
`msg` by the function you give.

The task fails, with the path and node's code, when the path cannot be watched
— for instance because nothing is there. Events arrive until the watcher is
[unwatched](#unwatch); the source is yours, so closing it is yours too, and
many watchers may deliver into one source.

    Task.bracket Source.new Source.close <| \events ->
        FileSystem.watch permission events PathChanged path
            |> Task.andThen (\_ -> loop events)

- ownership: keeps `toMsg` after it returns
- ownership: may call `toMsg` more than once

```geng
watchRecursive : Permission -> Source msg -> (WatchEvent -> msg) -> Path -> Task Error Watcher
```

Same as [watch](#watch), but this will also watch for changes in sub-directories.

A directory made after the watch began is watched as well. On Linux every
directory is watched by its name, so a file that is replaced by renaming
another over it, as many editors save, is still seen however often that
happens; a directory that cannot be read is left out rather than ending the
watch.

- ownership: keeps `toMsg` after it returns
- ownership: may call `toMsg` more than once

```geng
unwatch : Watcher -> Task x {}
```

Stop a watcher delivering events. Stopping one twice is not an error.

## Special paths

```geng
homeDirectory : Permission -> Task x Path
```

Find the [Path](FileSystem.Path#Path) that represents the home directory of the current user.

```geng
currentWorkingDirectory : Permission -> Task x Path
```

Returns the current working directory of the program.

This is the directory that all relative paths are relative to, and is usually the
directory that the program was executed from.

```geng
tmpDirectory : Permission -> Task x Path
```

Find a [Path](FileSystem.Path#Path) that represents a directory meant to hold temporary files.

```geng
devNull : Permission -> Task x Path
```

[Path](FileSystem.Path#Path) to a file which is always empty. Anything written to this file will be discarded.

## Errors

```geng
type Error
```

Represents an error that occured when working with the file system.

There are many different kinds of error depending on which operation you're performing and which
operating system you're performing it on. To figure out which error it is, you'll need
to use one of the helper functions below, or check the specific error code.

```geng
errorPath : Error -> Path
```

The path where the error occured.

```geng
errorCode : Error -> String
```

A string that identifies a specific kind of error. There can be several error codes for the
same kind of error, depending on the operating system that is in use.

```geng
errorToString : Error -> String
```

Returns a human readable description of the error.

```geng
errorIsPermissionDenied : Error -> Bool
```

If `True`, the error occured because you don't have the correct access permission to perform
the operation.

```geng
errorIsFileExists : Error -> Bool
```

If `True`, a file exists when it was expected not to.

```geng
errorIsDirectoryFound : Error -> Bool
```

If `True`, a file operation was attempted on a directory.

```geng
errorIsTooManyOpenFiles : Error -> Bool
```

If `True`, the application has too many open files.

```geng
errorIsNoSuchFileOrDirectory : Error -> Bool
```

If `True`, the code was passed a [Path](FileSystem.Path#Path) which points to a file or directory
that doesn't exist.

```geng
errorIsNotADirectory : Error -> Bool
```

If `True`, a directory was expected but it found a file or some other entity.

```geng
errorIsDirectoryNotEmpty : Error -> Bool
```

If `True`, the operation expected an empty directory, but the directory is not empty.

```geng
errorIsNotPermitted : Error -> Bool
```

If `True`, the operation was rejected because of missing privileges.

```geng
errorIsLinkLoop : Error -> Bool
```

If `True`, we seem to be stuck in a loop following link after link after...

```geng
errorIsPathTooLong : Error -> Bool
```

If `True`, the [Path](FileSystem.Path#Path) is too long.

```geng
errorIsInvalidInput : Error -> Bool
```

If `True`, the arguments passed to the function is invalid somehow.

```geng
errorIsIO : Error -> Bool
```

If `True`, the operation failed due to an IO error. This could be that the disk is
busy, or even corrupt.

## For `FileSystem.FileHandle`

These two are exposed so that `FileSystem.FileHandle`'s externs can fail with
this module's [`Error`](#Error) and answer its [`Metadata`](#Metadata).

```geng
errorAt : Path -> String -> String -> Error
```

An [Error](#Error) about `path`, from node's code and message.

Exposed for [FileSystem.FileHandle](FileSystem.FileHandle), whose externs
fail with one, as [accessPermissionsToInt](#accessPermissionsToInt) is.

```geng
metadataFromHost : Int -> Int -> Int -> Int -> Int64 -> Int -> Int64 -> Int64 -> Int64 -> Int64 -> Int64 -> Metadata
```

[Metadata](#Metadata) from what node's `fs.Stats` holds, the entity type
as an index and the times as milliseconds.

Exposed for [FileSystem.FileHandle](FileSystem.FileHandle), as
[errorAt](#errorAt) is.
