## Log  (log 0.1.0)

Builds for every target.

Diagnostics about a program, for whoever runs it.

A log line is not the program's output, which is `Console.write`, and not a
crash. It has a [`Level`](#Level), a message, and [fields](#Field):

    Log.logWith Log.Warning "job rejected"
        [ Log.string "job" job.id
        , Log.int "queued" (Array.length state.queue)
        ]

**On the BEAM a line is OTP's `logger`'s**: a report of the message and the
fields under the domain `[geng]`, so a release's `sys.config` sets its levels,
handlers and formatters, as it does for every Erlang and Elixir library, and
Geng's lines are in one stream with the supervisor and crash reports. A
program run as an escript logs to standard error.

**On JavaScript a line is written to standard error** — in a browser, to the
console method of its level — as the time in UTC, the level, the message and
each field as `key=value`:

    2026-09-23T14:05:01.123Z warning job rejected job=j-17 queued=4

**A native program writes the same line**, to standard error.

**The level at which lines are kept is `Notice` unless something says
otherwise**, which is OTP's default: `Info` and `Debug` are dropped until
[`setLevel`](#setLevel), a release's `sys.config`, or on JavaScript and
natively the `GENG_LOG_LEVEL` environment variable (`info`, `debug`, …) asks
for them.

Logging never fails: a line that cannot be written is dropped, as OTP drops
one a failing handler cannot take.

## Logging

```geng
type Level
    = Emergency
    | Alert
    | Critical
    | Error
    | Warning
    | Notice
    | Info
    | Debug
```

How severe a line is, most severe first. These are OTP's eight, which are
syslog's.

- implicit instances: Eq Level, Ord Level, Inspect Level

```geng
log : Level -> String -> Task x {}
```

A line at a level.

```geng
logWith : Level -> String -> Array Field -> Task x {}
```

A line at a level, with fields, and with the fields of every
[`withFields`](#withFields) the running task is inside of after them.

```geng
emergency : String -> Task x {}
```

`log Emergency`

```geng
alert : String -> Task x {}
```

`log Alert`

```geng
critical : String -> Task x {}
```

`log Critical`

```geng
error : String -> Task x {}
```

`log Error`

```geng
warning : String -> Task x {}
```

`log Warning`

```geng
notice : String -> Task x {}
```

`log Notice`

```geng
info : String -> Task x {}
```

`log Info`

```geng
debug : String -> Task x {}
```

`log Debug`

## Fields

```geng
type Field
```

A key and a typed value, which a structured handler renders as what it is.

**A key is a fixed name.** On the BEAM it becomes an atom, as every Erlang
handler expects a report's keys to be, and an atom is never freed: a program
that makes its keys up as it goes fills the atom table. Put what varies in the
value.

```geng
string : String -> String -> Field
```

A field whose value is a string.

```geng
int : String -> Int -> Field
```

A field whose value is an `Int`.

```geng
float : String -> Float -> Field
```

A field whose value is a `Float`.

```geng
bool : String -> Bool -> Field
```

A field whose value is a `Bool`.

```geng
withFields : Array Field -> Task x a -> Task x a
```

Run a task with these fields on every line it logs, and on every line of
every task it starts — a `Task.concurrent` child, a `Process.spawn` — and on no
line of any other task. A line's own field of the same key wins.

    Log.withFields [ Log.string "request" request.id ] (handle request)

The fields travel as the task's context (`Task.Context`), which is
strings, so a field set here reaches a line as a string even when it was an
`Int`.

- ownership: may keep a value of type x twice
- ownership: may keep a value of type a twice

## The level

```geng
setLevel : Level -> Task x {}
```

Keep lines at this level and every more severe one, from now on.

This is for a program that owns its node or its process, a command-line tool
whose `--verbose` or `--debug` asks for more. On the BEAM it sets `logger`'s
primary level, which is the whole node's: in an OTP release, where the
operator's `sys.config` sets the level, this overrides it for everything in the
node, so a release's own code should leave the level to its configuration.
