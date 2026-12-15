## ChildProcess  (node 0.1.0)

Builds for js, wasm only.

A running program is a process. A process spawned from another process is known as a child process.

This module allow you to spawn child processes.

## Initialization

```geng
type Permission
```

This value represents the permission to spawn child processes.

Only code you trust should have access to this value.

```geng
initialize : Task x Permission
```

Initialize the `ChildProcess` subsystem, which gains you the permission to
spawn child processes.

Only the application may call this, not a package it depends on: a
package that needs it takes a `Permission` from its caller.

## Running processes

```geng
type alias RunOptions =
    { shell : Shell, workingDirectory : WorkingDirectory, environmentVariables : EnvironmentVariables, maximumBytesWrittenToStreams : Int, runDuration : RunDuration }
```

Options to customize the execution of a child process created with [run](#run).

* `shell` is the shell to run the process in (if any)
* `workingDirectory` specifies the working directory of the process
* `environmentVariables` specifies the environment variables the process has access to
* `maximumBytesWrittenToStreams` specifies an upper bound of bytes that can be returned from the process
* `runDuration` specifies a maximum amount of time a process is allowed to run before exiting

```geng
defaultRunOptions : RunOptions
```

A nice default set of options for the [run](#run) function: no shell, so
the program gets its arguments as they are given (see [Shell](#Shell)).

```geng
type Shell
    = NoShell
    | DefaultShell
    | CustomShell String
```

Which shell should the child process run in?

* `NoShell` executes the program directly, its arguments passed as they are.
  This is the default.
* `DefaultShell` runs it through the system's shell: `/bin/sh`, or `cmd.exe`
  on Windows.
* `CustomShell` runs it through the shell named.

Under a shell, the program's name is given to the shell as written, so it may
be shell syntax on purpose (`run perm "ls *.txt | wc -l" [] options`), but
each argument is quoted for that shell: an argument is always one argument,
never a command, a glob or a variable. `cmd.exe` and PowerShell are told apart
by the shell's file name, and any other shell is quoted as a POSIX shell is,
in a form `sh`, `bash`, `zsh`, `dash` and `fish` all read alike. (Before
Geng, the default was the shell and the arguments were joined unquoted, so
`run perm "echo" [ "x; id" ] defaultRunOptions` ran `id`.)

Windows PowerShell 5.1 passes a `"` inside an argument, or a `\` ending one
that holds a space, to a program wrongly (fixed in PowerShell 7.3); the
argument is still never a command, but use `NoShell` where its exact text
matters.
On Windows, `NoShell` cannot run a batch file, a `.cmd` or `.bat`: node
refuses one (the task fails with `InitError` and `EINVAL`), and so does
Windows itself without `cmd.exe`. `npm`, `npx` and many other installed tools
are batch files. Run one with `DefaultShell`, which finds it as `cmd` does,
through `PATH` and `PATHEXT`; its arguments are escaped for `cmd` twice, since
a batch file reads them a second time, so they are still never a command.

- implicit instances: Eq Shell, Ord Shell, Inspect Shell

```geng
type WorkingDirectory
    = InheritWorkingDirectory
    | SetWorkingDirectory String
```

What should be the working directory of the process?

* `InheritWorkingDirectory` inherits the working directory from its parent
* `SetWorkingDirectory` sets the working directory to the specified value (doesn't affect parent)

- implicit instances: Eq WorkingDirectory, Ord WorkingDirectory, Inspect WorkingDirectory

```geng
type EnvironmentVariables
    = InheritEnvironmentVariables
    | MergeWithEnvironmentVariables (Dict String String)
    | ReplaceEnvironmentVariables (Dict String String)
```

What should be the environment variables of the process?

* `InheritEnvironmentVariables` inherits the environment variables from its parent
* `MergeWithEnvironmentVariables` inherits the environment variables from its parent, with the specified modifications
* `ReplaceEnvironmentVariables` sets the environment variables to the specified dictionary

- implicit instances: Eq EnvironmentVariables, Inspect EnvironmentVariables

```geng
type RunDuration
    = NoLimit
    | Milliseconds Int
```

How long is the process allowed to run before it's forcefully terminated?

* `NoLimit` means it can run forever
* `Milliseconds` sets the limit to the specified number of milliseconds

- implicit instances: Eq RunDuration, Ord RunDuration, Inspect RunDuration

```geng
run : Permission -> String -> Array String -> RunOptions -> Task FailedRun SuccessfulRun
```

Execute a process with a given name, arguments and options, and wait for it to terminate.

    run permission "cat" [ "my_file" ] defaultRunOptions

```geng
type alias SuccessfulRun =
    { stdout : Bytes, stderr : Bytes }
```

Return value when a process terminates without error

```geng
type FailedRun
    = InitError { program : String, arguments : Array String, errorCode : String }
    | ProgramError { ending : ProgramEnding, stdout : Bytes, stderr : Bytes }
```

Return value when a process terminates due to an error.

Running a child process can either fail due to a system error, like the requested program not being
installed, or due to an error in the program itself, like calling it with arguments it doesn't
recognize. A `ProgramError` says how the program ended, and has what it wrote until then.

- implicit instances: Eq FailedRun, Inspect FailedRun

```geng
type ProgramEnding
    = ExitedWith Int
    | TimedOut
    | KilledBy String
    | WroteTooMuch
```

How a program that was started ended, when it did not end well.

  - `ExitedWith`: it ended by itself, with this status. A failed [run](#run)
    never has 0 here; [waitForExit](#waitForExit) may.
  - `TimedOut`: it ran past `runDuration`, and was stopped.
  - `KilledBy`: a signal ended it, named as the system names it (`"SIGKILL"`),
    and not one this run sent.
  - `WroteTooMuch`: it wrote more than `maximumBytesWrittenToStreams`, and was
    stopped; what it wrote is cut at the limit.

Each of the last three was a `ProgramError` with an `exitCode` of -1, and
output cut at the limit looked like a program that failed (node#75).

- implicit instances: Eq ProgramEnding, Ord ProgramEnding, Inspect ProgramEnding

```geng
describeEnding : ProgramEnding -> String
```

How a program ended, as words to follow its name:

    describeEnding (ExitedWith 2) == "exited with status 2"
    describeEnding (KilledBy "SIGKILL") == "was ended by SIGKILL"

## Spawning processes

```geng
spawn : Permission -> String -> Array String -> SpawnOptions -> Task SpawnError Child
```

Spawn a process with a given name, arguments and options, and let it run in the background.
This is mostly helpful for starting long-running processes.

The task completes once the process has started, and fails if it could not be.

    spawn permission "tail" [ "my_file" ] (defaultSpawnOptions External)

```geng
type alias SpawnOptions =
    { shell : Shell, workingDirectory : WorkingDirectory, environmentVariables : EnvironmentVariables, runDuration : RunDuration, connection : Connection }
```

Options to customize the execution of a child process created with [spawn](#spawn).

* `shell` is the shell to run the process in (if any)
* `workingDirectory` specifies the working directory of the process
* `environmentVariables` specifies the environment variables the process has access to
* `runDuration` specifies a maximum amount of time a process is allowed to run before exiting
* `connection` lets you specify how the new process is connected to the application

```geng
type Connection
    = Integrated
    | External
    | Ignored
    | Detached
```

What relation should the newly spawned process have with the running application?

* `Integrated` means that the spawned process shares the stdin, stdout and stderr streams.
* `External` means that new streams are created for stdin, stdout and stderr, which [streams](#streams) gives the application for communicating with the new process.
* `Ignored` means the same as `External`, but anything written to stdin, stdout and stderr is discarded/ignored.
* `Detached` means the same as `Ignored`, but that the application will exit even if the child process hasn't finished executing.

- implicit instances: Eq Connection, Ord Connection, Inspect Connection

```geng
defaultSpawnOptions : Connection -> SpawnOptions
```

A nice default set of options for the [spawn](#spawn) function: no shell,
so the program gets its arguments as they are given (see [Shell](#Shell)).

```geng
type alias SpawnError =
    { program : String, arguments : Array String, errorCode : String }
```

Why a process could not be started: the program and arguments that were
given, and node's error code, like `ENOENT` for a program that does not exist.

A program that starts and then fails is not a `SpawnError`: it has an exit code,
which [waitForExit](#waitForExit) gives.

```geng
type Child
```

A running, or finished, child process.

```geng
streams : Child -> Maybe StreamIO
```

The streams connected to a process spawned with `External`, and `Nothing`
for any other connection.

```geng
type alias StreamIO =
    { input : Writable Bytes, output : Readable Bytes, error : Readable Bytes }
```

Streams that can be used to communicate with a spawned child process.

```geng
waitForExit : Child -> Task x ProgramEnding
```

Wait for a process to exit, and answer how it ended: `ExitedWith` its
status, 0 included, or `KilledBy` the signal that ended it. A process that has
already exited answers at once, and waiting twice answers the same.

A process that its `runDuration` stopped ended by the signal node sent it, or by
itself if it caught that signal: only [run](#run) says `TimedOut`. This was an
`Int`, -1 for every signal (Dnene138).

```geng
kill : Child -> Task x {}
```

Ask a process to terminate, with node's default signal. A process that has
already exited is not an error.
