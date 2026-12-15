## Os.Process  (os 0.1.0)

Builds for native only, because it names Os.File, Os.Internal.Row, Os.Path.

Other programs, run to their end or started beside this one.

A program is named as a shell would find it: a name with no `/` in it is
looked for in the directories of `PATH`, and one with a `/` is a path. No shell
reads the arguments, so a space, a `*` or a `$` in one is passed on as it is.
A program that wants a shell runs one, such as `sh` with `-c`, whose syntax is
the platform's.

On Windows a program is an executable: a batch file, a `.cmd` or `.bat` such
as `npm` or `npx`, is refused (`Other`), as Windows refuses one run without
`cmd.exe`. To run one, run `cmd.exe` with `/d /s /c` and the batch file's
command line, and know that `cmd` reads that line, and the batch file reads
its arguments again: an argument holding `"`, `&`, `|`, `%` or `^` can then
be read as a command. Pass such text another way, as a file or an
environment variable.

Starting a program costs the same however much memory this one holds.

What the operating system takes as bytes, a program's name, its arguments and
its environment variables, can be given as text, which is handed over as its
UTF-8, or as the bytes themselves with [`runAsBytes`](#runAsBytes),
[`spawnAsBytes`](#spawnAsBytes) and the `…AsBytes` variables, for a name or
an argument in another encoding, such as EUC-KR.

```geng
type Permission
```

The right to start other programs.

```geng
initialize : Task x Permission
```

The `Permission`. Only the application may call this, not a package it
depends on, as `ChildProcess.initialize` on `node`.

## Running a program to its end

```geng
run : Permission -> String -> Array String -> RunOptions -> Task FailedRun SuccessfulRun
```

Run a program with these arguments, and wait for it to end. Its standard
input is empty, and what it writes to its standard output and its standard
error is the answer.

    run permission "git" [ "status", "--short" ] defaultRunOptions

```geng
runAsBytes : Permission -> Bytes -> Array Bytes -> RunOptions -> Task FailedRun SuccessfulRun
```

[`run`](#run), with the program's name and its arguments given as their
bytes.

```geng
type alias RunOptions =
    { workingDirectory : Maybe Path, environmentVariables : EnvironmentVariables, maximumBytesWrittenToStreams : Int, runDuration : RunDuration }
```

How to [`run`](#run) a program.

  - `workingDirectory` is the directory it runs in, this program's when
    `Nothing`. A name with a `/` in it, such as `./build.sh`, is found from
    there.
  - `maximumBytesWrittenToStreams` is how many bytes each of its two outputs
    may hold. A program that writes more is asked to end, and the run fails
    with what it wrote up to the limit.
  - `runDuration` is how long it may run.

A program stopped by its duration or its limit is asked to end, then forced
to a second later; a second after that its outputs are no longer waited for,
since a program it started may still hold them, and the run fails with what
they gave until then.

```geng
defaultRunOptions : RunOptions
```

This program's directory and variables, a mebibyte of each output, and no
limit on time.

```geng
type EnvironmentVariables
    = InheritEnvironmentVariables
    | MergeWithEnvironmentVariables (Dict String String)
    | ReplaceEnvironmentVariables (Dict String String)
    | MergeWithEnvironmentVariablesAsBytes (Array { name : Bytes, value : Bytes })
    | ReplaceEnvironmentVariablesAsBytes (Array { name : Bytes, value : Bytes })
```

The environment variables a program is started with: this program's, this
program's with some added or replaced, or only the ones given.

When the given variables include `PATH`, the program is looked for in its
directories; otherwise in this program's `PATH`.

The `…AsBytes` variables are given as bytes, in the shape
[`Os.Env.getEnvironmentVariablesAsBytes`](Os.Env#getEnvironmentVariablesAsBytes)
answers, and are handed over as they are, in order: a name given twice is there
twice, and a program reading it, as `getenv` does, finds the first.

- implicit instances: Eq EnvironmentVariables, Inspect EnvironmentVariables

```geng
type RunDuration
    = NoLimit
    | Milliseconds Int
```

How long a program may run before it is asked to end, as
[`kill`](#kill) asks.

- implicit instances: Eq RunDuration, Ord RunDuration, Inspect RunDuration

```geng
type alias SuccessfulRun =
    { stdout : Bytes, stderr : Bytes }
```

What a program that ended with status 0 wrote to its standard output and
its standard error.

```geng
type FailedRun
    = InitError Error
    | ProgramError { ending : ProgramEnding, stdout : Bytes, stderr : Bytes }
```

Why a run failed.

  - `InitError`: the program could not be started, or its output could not be
    read. The error's path is the program's, or the working directory's when
    that was the trouble.
  - `ProgramError`: it started, and did not end well; `ending` says how it
    ended.

- implicit instances: Eq FailedRun, Inspect FailedRun

```geng
type ProgramEnding
    = ExitedWith Int
    | TimedOut
    | KilledBy String
    | WroteTooMuch
    | EndingUnknown
```

How a program that was started ended.

  - `ExitedWith`: it ended by itself, with this status. A failed
    [`run`](#run) never has 0 here; [`waitForExit`](#waitForExit) may.
  - `TimedOut`: it ran past `runDuration`, and `run` stopped it.
  - `KilledBy`: a signal ended it, named as the system names it
    (`"SIGKILL"`), and not one a `run` sent. On Windows, which has no
    signals, a child [`kill`](#kill) ended is `KilledBy "TerminateProcess"`.
  - `WroteTooMuch`: it wrote more than `maximumBytesWrittenToStreams`, and
    `run` stopped it; what it wrote is cut at the limit.
  - `EndingUnknown`: it ended, and the system kept no record of how. Linux
    does that when this program ignores `SIGCHLD`.

A spawned child that its `runDuration` stopped is not `TimedOut`, since only
`run` keeps track of that. It ended by the `SIGTERM` it was sent, or by itself
if it caught that signal. These were all a `ProgramError` with an `exitCode`
of -1, or a `waitForExit` of -1 (Dnene132, Dnene138).

- implicit instances: Eq ProgramEnding, Ord ProgramEnding, Inspect ProgramEnding

```geng
describeEnding : ProgramEnding -> String
```

An ending in words, after the program's name: "exited with status 2", "was
ended by SIGKILL".

## Starting a program beside this one

```geng
spawn : Permission -> String -> Array String -> SpawnOptions -> Task Error Child
```

Start a program with these arguments, and answer as soon as it has
started. Its end is [`waitForExit`](#waitForExit)'s.

    spawn permission "cat" [] (defaultSpawnOptions External)

A program that could not be started fails with an error whose path is the
program's, or the working directory's when that was the trouble.

```geng
spawnAsBytes : Permission -> Bytes -> Array Bytes -> SpawnOptions -> Task Error Child
```

[`spawn`](#spawn), with the program's name and its arguments given as their
bytes.

```geng
type alias SpawnOptions =
    { workingDirectory : Maybe Path, environmentVariables : EnvironmentVariables, runDuration : RunDuration, connection : Connection }
```

How to [`spawn`](#spawn) a program: [`RunOptions`](#RunOptions)'s
directory, variables and duration, and how it is connected to this one.

```geng
defaultSpawnOptions : Connection -> SpawnOptions
```

This program's directory and variables, no limit on time, and the
connection given.

```geng
type Connection
    = Integrated
    | External
    | Ignored
    | Terminal TerminalOptions
```

What a started program's standard input, output and error are.

  - `Integrated`: this program's own. What it writes is written where this
    program's output goes, and it reads what this program would.
  - `External`: pipes to this program, which [`pipes`](#pipes) gives.
  - `Ignored`: nothing to read and nowhere to write, as `/dev/null` is.
  - `Terminal`: a terminal of its own, of the size given, as a terminal
    emulator starts a shell. [`terminal`](#terminal) gives this program's
    side of it.

A started program does not keep this one running: when this program's `main`
completes, the program ends, and a child that is still running goes on alone.

- implicit instances: Eq Connection, Ord Connection, Inspect Connection

```geng
type Child
```

A program that was started, running or ended.

```geng
pipes : Child -> Maybe Pipes
```

The pipes of a child started with `External`, and `Nothing` for any other
connection.

```geng
type alias Pipes =
    { input : Handle, output : Handle, error : Handle }
```

The pipes to an `External` child, as [`Os.File`](Os.File) handles: this
program writes the child's standard input to `input`, and reads its standard
output from `output` and its standard error from `error`, in pieces.

A child reads its input until `input` is closed, so a program that has written
all of it closes it. Each is this program's to [`close`](Os.File#close), and
stays open, holding a descriptor, until it is.

```geng
waitForExit : Child -> Task x ProgramEnding
```

Wait for a child to end, and answer how it ended: `ExitedWith` its
status, 0 included, `KilledBy` a signal, or `EndingUnknown`. A child that has
ended answers at once, and waiting twice answers the same.

A child that its `runDuration` stopped ended by the `SIGTERM` it was sent, or
by itself if it caught that signal; on Windows, `KilledBy
"TerminateProcess"`.

Until a child's end has been waited for, the platform keeps a record of it.

```geng
kill : Child -> Task x {}
```

Ask a child to end: on Linux, `SIGTERM`, which a program can catch and
take its time over. A child that has ended is left alone. On Windows a
child is ended at once (`TerminateProcess`), as
[`killForcibly`](#killForcibly) ends one.

```geng
killForcibly : Child -> Task x {}
```

End a child, which it cannot catch or put off: on Linux `SIGKILL`, on
Windows what [`kill`](#kill) does. A child that has ended is left alone, so a
call after its end does not reach another process that has its id.
[`run`](#run) asks first and forces a second later.

## A program on a terminal

```geng
type alias TerminalOptions =
    { columns : Int, rows : Int, widthInPixels : Int, heightInPixels : Int, utf8 : Bool }
```

A [`Terminal`](#Connection) connection: its size, and whether it reads
what is typed as UTF-8, so that erasing a character erases all of its bytes
(`IUTF8`). A terminal showing another encoding, such as EUC-KR, sets `utf8`
to `False`.

Each of `columns` and `rows` is 1 to 32,767, the most a Windows console
can have, on every platform; a size outside that fails the
[`spawn`](#spawn) before anything is started.

On Windows the terminal is a pseudo console. A pseudo console reads and writes
UTF-8 whatever `utf8` says.

```geng
terminal : Child -> Maybe Terminal
```

The terminal of a child started with `Terminal`, and `Nothing` for any
other connection.

```geng
type Terminal
```

This program's side of the terminal a child was started on.

```geng
terminalHandle : Terminal -> Handle
```

What this program reads the program's output from, and writes what is
typed to, in pieces, as a pipe's [`Os.File`](Os.File) handle is read and
written. Reading it answers the end once the program, and every program it
left on the terminal, has ended; what is written after that is lost.

[Closing](Os.File#close) it hangs the terminal up: the program on it is sent
`SIGHUP`. It is this program's to close, and stays open, holding a
descriptor, until it is.

On Windows a pseudo console does not end when the programs on it do, so it
is closed when the program started on it ends; the read then answers the end
once the console has written what it holds, and a program left on it ends
with it. Closing the handle closes the console, which the program on it is
told of as the console closing, its `Os.Signal.Terminate`.

```geng
resize : Terminal -> TerminalSize -> Task Error {}
```

Make the terminal this size. The program on it is told (`SIGWINCH`); a
program that has ended is not, and the resize does nothing.

```geng
type alias TerminalSize =
    { columns : Int, rows : Int, widthInPixels : Int, heightInPixels : Int }
```

A terminal's size, for [`resize`](#resize): its columns and rows, 1 to
32,767 each, and its size in pixels, 0 to 65,535 each, 0 when not known.

The pixels are what a program on the terminal reads with its size
(`TIOCGWINSZ`'s `ws_xpixel` and `ws_ypixel`), as programs that draw
images size them by. On Windows a pseudo console has no size in pixels,
and they are not passed on.

```geng
foreground : Terminal -> Task Error (Maybe String)
```

What runs in the terminal's foreground: `Nothing` while the program
started on it does, and the name of another it started that does, as a
shell's command line runs in front of it. A terminal emulator asks before
closing a terminal whose shell is running something.

On Linux the terminal's foreground process group is the program's own
while it is in front, and another's while a command line runs, which only
a shell with job control (an interactive one, or `set -m`) gives it; the
name is the group's leader's, as `/proc` says it, and empty when it cannot
be read. On Windows a console has no foreground group: the newest program
the started one started and still running stands for one, and its name is
its executable's. A program that has ended has `Nothing` in front.

```geng
foregroundAsBytes : Terminal -> Task Error (Maybe Bytes)
```

[`foreground`](#foreground), the name as the system's bytes.

```geng
directory : Terminal -> Task Error (Maybe Path)
```

The working directory of the program started on the terminal, as a
shell's `cd` leaves it: so that a terminal emulator can open a new terminal
where the user is. `Nothing` once the program has ended, and on Linux while the
directory it is in has been removed.

On Linux it is the program's own, as `/proc` says it. On 64-bit Windows it
is the process's current directory, read from it, which `cmd`'s `cd` moves
and PowerShell's `Set-Location` does not: a PowerShell's is where it
started. A 32-bit Windows build answers `Nothing`.

## This process and others

```geng
currentId : Task x Int
```

This process's id, as the system numbers processes.

```geng
isRunning : Int -> Task x Bool
```

Whether a process with this id is running now. An id is reused once
its process has ended, so `True` says some process has it, not that it is
the one that had it before; a program that keeps ids keeps something that
tells its own apart too, or accepts that.

Linux asks `kill(id, 0)`, a process another user owns counting as running;
Windows opens the process and asks whether it has an exit code yet.
