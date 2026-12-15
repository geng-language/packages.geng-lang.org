## Os.Signal  (os 0.1.0)

Builds for native only, because it names Os.Internal.Row, Os.Path.

Signals another program sends this one, delivered into a `Source` as any
other event is.

A signal a program does not listen for does what it always does: `Terminate`,
`Hangup`, `Interrupt` and the others end the program at once, and no
`Task.finally` runs. While a program listens for one, it no longer ends the
program; it arrives in the source instead, and the program decides what to do,
such as closing what it holds and then returning from `main`.

    Os.Signal.initialize
        |> Task.andThen
            (\permission ->
                Os.Signal.listen permission [ Os.Signal.Terminate, Os.Signal.Hangup ] events Stopping
            )

A signal the program was started with ignored, as `nohup` ignores `Hangup`
and a shell ignores `Interrupt` for a job it runs in the background, stays
ignored: listening for it delivers nothing.

Signals another program sends are counted by kind and not by sending, so
two `Terminate`s sent close together may arrive as one.

Another program started from this one starts with every signal as it would
from a shell, whatever this one listens for.

On Windows, which has no signals one program sends another, these are a
console's control events: Ctrl-C and Ctrl-Break are `Interrupt`, the console
closing and the system shutting down are `Terminate`, and the user logging off
is `Hangup`. `Quit`, `User1` and `User2` have no event, and listening for one
fails, naming it. Windows ends a program a few seconds after its console
closes, or after it is told of a shut-down or a log-off, whatever it does, so a
program listening for `Terminate` or `Hangup` has that long to finish.

```geng
type Permission
```

The right to take signals from the program. A signal belongs to the whole
program, so a package may not take one it has not been handed the right to.

```geng
initialize : Task x Permission
```

The `Permission`. Only the application may call this, not a package it
depends on.

```geng
type Signal
    = Hangup
    | Interrupt
    | Quit
    | Terminate
    | User1
    | User2
```

The signals a program can listen for, by their POSIX names: `SIGHUP`,
`SIGINT`, `SIGQUIT`, `SIGTERM`, `SIGUSR1` and `SIGUSR2`.

`SIGKILL` and `SIGSTOP` cannot be listened for, on any system. `SIGCHLD` is
not here, since `Os.Process.waitForExit` waits for a child without it, and
`SIGPIPE` is not, since `Os.File` answers a closed pipe with an error.

- implicit instances: Eq Signal, Ord Signal, Inspect Signal

```geng
type Listener
```

Listening for some signals, until [`stop`](#stop).

```geng
listen : Permission -> Array Signal -> Source msg -> (Signal -> msg) -> Task Error Listener
```

Deliver each of these signals into the source, made into a message, until
the listener is stopped or the source is closed. Several listeners may listen
for the same signal, and each is handed it.

It fails when the system will not open the descriptor signals are read
from, as when the program has as many files open as it may, and on Windows
for a signal it has no event for; nothing is then listened for.

It costs a few system calls, and while anything listens the scheduler waits
on one more descriptor.

- ownership: keeps `toMsg` after it returns
- ownership: may call `toMsg` more than once

```geng
stop : Listener -> Task x {}
```

Stop a listener. A signal no other listener listens for does what it did
before the program listened for it, from when this answers. One that arrived
before and was not yet delivered is dropped. Stopping a listener twice is not
an error.
