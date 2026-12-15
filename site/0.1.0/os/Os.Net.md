## Os.Net  (os 0.1.0)

Builds for native only, because it names Os.Internal.Row, Os.Path.

Connections over TCP: a host's name looked up, a connection made to it, and
bytes read and written as on a pipe.

    Net.connect permission { host = "example.com", port = 22 }
        |> Task.andThen (\socket -> Net.write (Bytes.fromString "hello") socket)

A connect has no timeout of its own: race it against
[`Process.sleep`](Process#sleep), and the connection that lost is given up
and closed.

```geng
type Permission
```

The right to make connections.

```geng
initialize : Task x Permission
```

The `Permission`. Only the application may call this, not a package it
depends on.

```geng
type Socket
```

A connection, open until [`close`](#close). `name` is the host and the
port as `connect` was given them, for its errors.

```geng
connect : Permission -> { host : String, port : Int } -> Task Error Socket
```

Connect to a host by its name or its address, IPv4 or IPv6 (written
without brackets), at a port from 1 to 65535.

The name is looked up while the rest of the program runs, and its addresses
are tried as RFC 8305 says (Happy Eyeballs): one family's and then the
other's in turn, each started 250 ms after the one before, or as soon as an
attempt fails, and the first to connect is the answer. The others are
closed. A connection's keys are not held back to fill a packet (`TCP_NODELAY`).

A name that names nothing fails with `NotFound`; an address that refuses
with `ConnectionRefused`; one that cannot be reached with `Unreachable` or,
after the system's own wait, `TimedOut`. When every address fails, the
error is the last one's.

```geng
connectLocal : Permission -> Path -> Task Error Socket
```

Connect to a Unix-domain stream socket by its path, as `ssh-agent`'s
(`SSH_AUTH_SOCK`) is. It is answered at once. A path where no socket is fails
with `NotFound`, one nothing listens on with `ConnectionRefused`.

Only on POSIX: on Windows it fails with `Other`, since an agent or a
server there listens on a named pipe, which [`Os.File.open`](Os.File#open)
opens.

```geng
read : Socket -> Task Error Bytes
```

The next bytes the other end sent, at most 65,536, waiting until some
come; none once it has closed its side. A read that loses a race keeps
what it had taken for the next, as a pipe's does.

```geng
write : Bytes -> Socket -> Task Error {}
```

Send every byte, waiting while the connection takes no more.

```geng
writeSome : Bytes -> Socket -> Task Error Int
```

Send what the connection takes now, and answer how many bytes that was,
0 when it takes none. It never waits: a loop keeps the rest and races
[`writable`](#writable) beside its read.

```geng
writable : Socket -> Task Error {}
```

Wait until the connection takes bytes again, at once if it does now. It
takes nothing, so a race may cancel it and lose nothing.

```geng
limitUnsent : Int -> Socket -> Task Error {}
```

Keep at most about `bytes` written and not yet sent in the system's
buffer: [`writable`](#writable) waits until less than that is left unsent, and
so does [`write`](#write) between its pieces. A loop that races `writable` to
send a large transfer beside small, urgent writes, as an ssh session's keys
beside a file, keeps the urgent ones from waiting behind the whole buffer,
which on a busy link is tens of milliseconds.

On Linux it is `TCP_NOTSENT_LOWAT`. On Windows it does nothing yet: the
socket's writes wait as before (the register's item).

```geng
close : Socket -> Task Error {}
```

Close the connection. A read or a write after it fails.

## Listening

```geng
type Listener
```

A socket that takes connections, open until
[`closeListener`](#closeListener).

```geng
listen : Permission -> { host : String, port : Int } -> Task Error Listener
```

Listen at an address, or a name's first address, and a port: 0 for one
the system chooses, which [`listenerPort`](#listenerPort) answers.
`"127.0.0.1"` takes connections from this machine only, `"0.0.0.0"` from
anywhere.

```geng
listenerPort : Listener -> Task Error Int
```

The port the listener is at.

```geng
accept : Listener -> Task Error Socket
```

The next connection made to the listener, waiting until one is. An
accept that loses a race keeps the connection it took for the next.

```geng
closeListener : Listener -> Task Error {}
```

Stop listening. Connections already accepted stay open.
