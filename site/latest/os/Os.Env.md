## Os.Env  (os 0.1.0)

Builds for native only, because it names Os.Internal.Row, Os.Path.

How a native program was started, and how it ends.

A program is a `main : Task Never {}`, built with `geng make` into an
executable. It ends when that task completes, with the status set by
[`setExitCode`](#setExitCode), or 0, or sooner with [`exit`](#exit) or
[`exitWithCode`](#exitWithCode).

On Linux an argument and an environment variable are byte strings with no
encoding. Each comes two ways: as a `String`, with U+FFFD for each maximal
subpart of a sequence that is not UTF-8, as [`Os.Path.toString`](Os.Path#toString)
repairs a path, and as the `Bytes` the program was given, for a program that
knows the encoding or passes the bytes on. Which locale the program runs in
changes neither.

## Environment

```geng
type alias Environment =
    { args : Array String, argsAsBytes : Array Bytes }
```

How the program was started.

`args` are the arguments after the program's name, repaired to text, and
`argsAsBytes` the same arguments as the bytes the program was given. The two
arrays have the same length, and an argument that is UTF-8 is the same in
both.

```geng
getEnvironment : Task x Environment
```

The `Environment` a `main : Task Never {}` runs in.

Only the application may call this, not a package it depends on, as
`Node.getEnvironment`.

```geng
getEnvironmentVariables : Task x (Dict String String)
```

The operating system's environment variables, each name and value repaired
to text as an argument is.

Where two variables have the same name, the first in the environment is the
one kept, as C's `getenv` answers it. Two names that differ only in bytes that
are not UTF-8 can repair to the same text; the first of those is kept too.

```geng
getEnvironmentVariablesAsBytes : Task x (Array { name : Bytes, value : Bytes })
```

The operating system's environment variables as the bytes the program was
given, in the environment's order, with a name that appears twice appearing
twice.

A name is split from its value at the first `=` after its first byte. An entry
with no `=` is not a variable and is left out.

## Directories

```geng
workingDirectory : Task Error Path
```

The directory a relative path starts from. It fails when that directory
has been removed since the program started (`NotFound`), or cannot be read.

```geng
homeDirectory : Task Error Path
```

The user's home directory: `HOME` when it is set, and otherwise what the
platform's user database says. It fails with `NotFound` when neither says.

```geng
executable : Task Error Path
```

The file this program was started from, as an absolute path: so that
a program can start itself again with other arguments, as a terminal starts
its settings window. On Linux it is what `/proc/self/exe` names, so a link it
was started through is read through; on Windows what `GetModuleFileNameW`
answers. On Linux a file removed or replaced since the program started (a
package upgraded under it) answers `/proc/self/exe`, which a spawn runs as this
program's own image, the path it was at naming nothing or another program; on
Windows a file in use cannot be removed.

## The terminal

```geng
standardOutputTerminal : Task x (Maybe { columns : Int, rows : Int })
```

The size of the terminal this program's standard output is, or
`Nothing` when standard output is not a terminal (a pipe, a file): what a
program asks before it colours or wraps what it prints. A terminal that has
not been given a size says 0 for each.

```geng
standardErrorTerminal : Task x (Maybe { columns : Int, rows : Int })
```

The size of the terminal this program's standard error is, or `Nothing`
when standard error is not a terminal: [standardOutputTerminal](#standardOutputTerminal)
for what a program writes to standard error. The two differ when one of them
is sent to a file or a pipe (`program 2> errors.log`, `program | less`).

## Exit

```geng
exit : Task x a
```

End the program with exit status 0.

This is:

    exitWithCode 0

```geng
exitWithCode : UInt8 -> Task x a
```

End the program with an exit status, without waiting for the rest of it.

The task never completes. What the program wrote with `Console` is already
written, since `Console` does not buffer, but nothing else still running is
waited for: a timer, a file being written or a child being waited on is
abandoned.

The status is a `UInt8`, 0 to 255, which is what every platform's parent can
read: POSIX keeps a status's low eight bits. A literal needs no annotation,
`exitWithCode 2`. An `Int` becomes one through
[UInt8.fromIntChecked](UInt8#fromIntChecked), which answers `Nothing` out of
range; [UInt8.fromInt](UInt8#fromInt) saturates, so a negative `Int` would
end the program with 0, which reads as success.

A program that has only a status to set, and would rather finish what it is
doing, sets it with [`setExitCode`](#setExitCode) and lets `main` complete.

```geng
setExitCode : UInt8 -> Task x {}
```

Set the status the program ends with once `main` completes.

This does not end the program. The last status set wins. A crash still ends
the program with status 1, whatever was set.

    main : Task Never {}
    main =
        run
            |> Task.onError
                (\error ->
                    Console.writeErr (errorToString error)
                        |> Task.andThen (\_ -> Os.Env.setExitCode 2)
                )
