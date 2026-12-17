## Beam  (beam 0.1.0)

Builds for beam only.

What a program running on the BEAM can learn about how it was started, and
how it ends.

This is the `beam` runtime's answer to `Node`, and its first part: the
arguments, the environment and the exit status, the smallest platform a
program needs. A program is a `main : Task Never {}`, built with `geng make`
into an escript and a directory of modules. It ends when that task
completes, with the status set by [`setExitCode`](#setExitCode), or sooner
with [`exit`](#exit) or [`exitWithCode`](#exitWithCode).

**In an OTP release a program is an application**: its `main` runs under the
application's supervisor, and when it ends the node stops with `init:stop` and
the status, which stops every application of the release in order first. The
escript's node is the program's, and it halts.

`Beam.Server` and `Beam.Worker` are the other side: Geng code that an Erlang
program starts, as a `gen_server` or as a child of a supervisor.

## Environment

```geng
type alias Environment =
    { args : Array String, argsAsBytes : Array Bytes }
```

How the program was started.

`args` are the arguments after the program's name: the escript's command
line, or what follows `-extra` when the modules are run with
`erl -s geng_main main -extra …`. A library an Erlang program loads has none.
An argument that is not UTF-8 is repaired to text by `Bytes.toStringLossy`,
because a `String` is UTF-8 and the operating system does not promise it.

`argsAsBytes` are the same arguments as the bytes they were, for a program
that reads them in another encoding, such as EUC-KR, as `Os.Env`'s are.

```geng
getEnvironment : Task x Environment
```

The `Environment` a `main : Task Never {}` runs in.

Only the application may call this, not a package it depends on, as
`Node.getEnvironment`.

```geng
getEnvironmentVariables : Task x (Dict String String)
```

The operating system's environment variables. A name or a value that is not
UTF-8 is repaired the way an argument is.

```geng
getEnvironmentVariablesAsBytes : Task x (Array { name : Bytes, value : Bytes })
```

The operating system's environment variables as their bytes.

Under a UTF-8 locale, or `+fnu`, the emulator hands over a value that is not
UTF-8 so that it cannot be told from one that is, and it is read as one that is:
`B0 A1` arrives as `C2 B0 C2 A1`. Under any other locale, an EUC-KR one among
them, every value arrives as its bytes.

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

The task never completes. What the program has written to standard output and
standard error is written through first, as it is when `main` completes, but
nothing else still running is waited for.

The status is a `UInt8`, 0 to 255, which is what every platform's parent can
read: POSIX keeps a status's low eight bits. A literal needs no annotation,
`exitWithCode 2`. An `Int` becomes one through
[UInt8.fromIntChecked](UInt8#fromIntChecked), which answers `Nothing` out of
range; [UInt8.fromInt](UInt8#fromInt) saturates, so a negative `Int` would
end the program with 0, which reads as success.

**This ends the Erlang node**, which for an escript is the program. In an OTP
release it is the release's, and the node stops in order instead: every
application's supervisors shut down, and then it exits with the status. A
library that an Erlang program loads should not call it: the node is the host's.

```geng
setExitCode : UInt8 -> Task x {}
```

Set the status the program exits with once `main` completes.

This does not end the program. The last status set wins, from whichever
process of the program sets it.

## Terminal

```geng
standardOutputTerminal : Task x (Maybe { columns : Int, rows : Int })
```

The size of the terminal this program's standard output is, or `Nothing`
when standard output is not a terminal (a pipe, a file): what a program asks
before it colours or wraps what it prints, as `Os.Env.standardOutputTerminal`
answers on `os`. A terminal that has not been given a size says 0 for each.

```geng
standardErrorTerminal : Task x (Maybe { columns : Int, rows : Int })
```

[standardOutputTerminal](#standardOutputTerminal) for standard error, which
can be a terminal while standard output is not (`program | less`), or the
other way round (`program 2> errors.log`).
