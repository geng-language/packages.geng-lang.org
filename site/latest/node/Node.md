## Node  (node 0.1.0)

Builds for js, wasm only, because it names FileSystem.Path.

What a program running on NodeJS can learn about where it runs, how it ends,
and the signals it can listen for.

A program is a `main : Task Never {}`. It ends when that task completes, with
the status set by [`setExitCode`](#setExitCode), or sooner with
[`exit`](#exit) or [`exitWithCode`](#exitWithCode).

## Environment information

```geng
type alias Environment =
    { platform : Platform, cpuArchitecture : CpuArchitecture, applicationPath : Path, args : Array String, stdout : Writable Bytes, stderr : Writable Bytes, stdin : Readable Bytes }
```

Contains information about the environment your application was initiated in.

* `platform` and `cpuArchitecture` tells you something about the operating system and machine your application is running on.
* `applicationPath` is the path to the currently executing program.
* `args` is an `Array` of the arguments passed to your application.
* `stdout`, `stderr` and `stdin` are streams you can use to communicate with the outside world. Take a closer look at the `WebStream` module for more information.

```geng
getEnvironment : Task x Environment
```

The `Environment` a `main : Task Never {}` runs in.

Only the application may call this, not a package it depends on: the
environment is what `init` was handed and nobody else was.

```geng
getEnvironmentVariables : Task x (Dict String String)
```

Get a `Dict` of environment variables.

```geng
type Platform
    = Win32
    | Darwin
    | Linux
    | FreeBSD
    | OpenBSD
    | SunOS
    | Aix
    | UnknownPlatform String
```

The platform, or operating system, that your application is running on.

- implicit instances: Eq Platform, Ord Platform, Inspect Platform

```geng
getPlatform : Task x Platform
```

Retrieve the platform of the computer running the application.

```geng
type CpuArchitecture
    = Arm
    | Arm64
    | IA32
    | Mips
    | Mipsel
    | PPC
    | PPC64
    | S390
    | S390x
    | X64
    | UnknownArchitecture String
```

The CPU architecture your application is running on.

- implicit instances: Eq CpuArchitecture, Ord CpuArchitecture, Inspect CpuArchitecture

```geng
getCpuArchitecture : Task x CpuArchitecture
```

Retrieve the CPU architecture of the computer running the application.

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

The exit status can be read by other processes on your system. Any value other
than 0 is considered an error, but there are no other formal requirements for
what makes an exit status.

The status is a `UInt8`, 0 to 255, which is what every platform's parent can
read: POSIX keeps a status's low eight bits. A literal needs no annotation,
`exitWithCode 2`. An `Int` becomes one through
[UInt8.fromIntChecked](UInt8#fromIntChecked), which answers `Nothing` out of
range; [UInt8.fromInt](UInt8#fromInt) saturates, so a negative `Int` would
end the program with 0, which reads as success.

The task never completes. Standard output and standard error are written
through before the program ends, as they are when `main` completes, but
anything else still running is not waited for: a file being written or a
request in flight is abandoned.

A program that has only a status to set, and would rather finish what it is
doing, sets it with [`setExitCode`](#setExitCode) and lets `main` complete.

```geng
setExitCode : UInt8 -> Task x {}
```

Set the error code that the program will return once it finishes.

Note: This will not terminate your program, so things like http calls
or writes to the filesystem will be allowed to complete. However,
the program will only exit once there are no ongoing tasks.

## Signals

```geng
type Listener
```

A signal listener, which delivers until it is [removed](#removeListener).

```geng
onSignalInterrupt : Source msg -> msg -> Task x Listener
```

Deliver `msg` into a [`Source`](Source#Source) every time the program
receives `SIGINT`, which is usually Ctrl-C in a terminal.

While a listener is installed the signal no longer ends the program: that is
yours to do, typically by letting `main` complete. The source is yours, and
many listeners may deliver into one.

- ownership: takes `msg`

```geng
onSignalTerminate : Source msg -> msg -> Task x Listener
```

Deliver `msg` into a [`Source`](Source#Source) every time the program
receives `SIGTERM`. As with [`onSignalInterrupt`](#onSignalInterrupt), the
signal no longer ends the program while a listener is installed.

- ownership: takes `msg`

```geng
removeListener : Listener -> Task x {}
```

Stop a listener delivering. Once none is left for a signal, the signal ends
the program again. Removing one twice is not an error.
