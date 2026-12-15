## Test.Beam  (test-runner-beam 0.1.0)

Builds for beam only, because it names Beam.Supervisor.

What a test on the BEAM does with processes: start one that is stopped when
its test ends, and receive what one sends.

Each test that [`Test.Runner.Beam`](Test-Runner-Beam) runs, with its set-up and
tear-down, has a supervisor of its own. What [`start`](#start) starts is its
child, stopped with it when the test has ended, as ExUnit's `start_supervised`
is:

    Test.test "a counter counts" <| \_ ->
        Test.Beam.start (Supervisor.server "counter" Counter.spec)
            |> Task.mapError inspect
            |> Task.andThen (\counter -> Client.call counter Counter.Incr)
            |> Task.map (\n -> Expect.equal 1 n)

A test's own process drops what it is sent, as `main`'s does, so a
test that expects a message makes a [`Mailbox`](#Mailbox), hands its
[`pid`](#pid) to what it tests, and [`receive`](#receive)s from it, as ExUnit's
`assert_receive` does, with a deadline.

```geng
start : Child -> Task StartError Pid
```

Start a child under the test's supervisor: it runs until the test it was
started in has ended, its tear-down too.

```geng
type StartError
    = NotInATest
    | StartFailed StartError
```

Why [`start`](#start) did not start the child: it was not asked from inside
a test that `Test.Runner.Beam` runs, or the supervisor refused it.

- implicit instances: Eq StartError, Ord StartError, Inspect StartError

```geng
type Mailbox msg
```

A process that keeps what it is sent for a test to receive, checked against
`msg` as it is received. It ends with the test it was made in.

```geng
mailbox : Task Never (Mailbox msg)
```

A new mailbox, in the scope of the test that makes it.

```geng
pid : Mailbox msg -> Pid
```

The process to send a mailbox's messages to.

```geng
receive : Inbound msg => Int -> Mailbox msg -> Task ReceiveError msg
```

The next message the mailbox was sent, waiting at most so many
milliseconds for it.

```geng
type ReceiveError
    = TimedOut
    | NotA String
```

Why [`receive`](#receive) has no message: none came before the deadline,
or the one that came is not a `msg`, which says what it was.

- implicit instances: Eq ReceiveError, Ord ReceiveError, Inspect ReceiveError
