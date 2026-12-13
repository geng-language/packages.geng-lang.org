## Beam.Supervisor  (beam 0.1.0)

Builds for beam only.

An OTP supervision tree, declared in Geng.

A supervisor starts its children in order, restarts one that ends as its
[`Restart`](#Restart) says, and stops them in the reverse order when it stops.
A child is a server, a state machine, a worker, a supervisor of its own, or a
dynamic supervisor Geng code adds children to later:

    supervisor : Supervisor
    supervisor =
        Supervisor.oneForOne
            [ Supervisor.server "store" store
            , Supervisor.worker "sweeper" Sweep.run
            , Supervisor.dynamic "jobs"
            ]

**An application's tree** is the `supervisor` value of the module its
`geng.toml` names, `[application] supervisor = "Grid.Tree"`: the application
starts it, and stopping the application stops everything in it, which is what
lets an upgrade replace the whole build.

**A server is named by its callbacks**, a [`Server.Spec`](Beam-Server#Spec),
not by its module, so the compiler checks its argument, its requests and its
replies. It is registered locally under its id, so Erlang and
[`Beam.Client`](Beam-Client) reach it by name; an id is an atom, and an atom is
never freed, so ids are fixed names, not ones a program makes up as it goes.

**A child made up as the program goes**, a process per user, per board or per
document, is named in a [`registry`](#registry) instead, by its id as a
string, with [`withRegistry`](#withRegistry), and found with
[`Beam.Registry.whereis`](Beam-Registry#whereis):

    supervisor : Supervisor
    supervisor =
        Supervisor.restForOne
            [ Supervisor.registry "boards-by-name"
            , Supervisor.dynamic "boards"
            ]

    open : String -> Task Supervisor.StartError Pid
    open name =
        Supervisor.server name Board.spec
            |> Supervisor.withRegistry "boards-by-name"
            |> Supervisor.withRestart Supervisor.Transient
            |> Supervisor.startChild "boards"

A task started this way is an OTP child, which is the one way a Geng task is
given a life of its own: its supervisor is its parent, its errors are
handled before it starts (`Task Never`), and a shutdown cancels it with its
release handlers run.

## Supervisors

```geng
type Supervisor
```

A supervisor: how it restarts its children, how often it may before it
gives up itself, and the children.

```geng
oneForOne : Array Child -> Supervisor
```

A supervisor that restarts only the child that ended.

```geng
oneForAll : Array Child -> Supervisor
```

A supervisor that restarts every child when one ends.

```geng
restForOne : Array Child -> Supervisor
```

A supervisor that restarts the child that ended and every child started
after it.

```geng
withIntensity : { restarts : Int, seconds : Int } -> Supervisor -> Supervisor
```

How many restarts in how many seconds the supervisor allows before it ends
itself, for its own supervisor to handle. OTP's default is one in five.

## Children

```geng
type Child
```

One child of a supervisor.

```geng
server : String -> Spec state -> Child
```

A server, registered locally under its id.

```geng
stateMachine : String -> Spec state data -> Child
```

A state machine, a `gen_statem`, registered locally under its id as a
server is.

```geng
worker : String -> Task Never {} -> Child
```

A worker: a task run under the supervisor. A task that completes ends the
child with reason `normal`.

```geng
tree : String -> Supervisor -> Child
```

A supervisor of its own, as a child.

```geng
dynamic : String -> Child
```

A supervisor with no children to begin with, registered locally under its
id, which [`startChild`](#startChild) adds children to.

```geng
type Restart
    = Permanent
    | Transient
    | Temporary
```

When a child that has ended is started again: `Permanent` always,
`Transient` only when it ended abnormally, `Temporary` never.

- implicit instances: Eq Restart, Ord Restart, Inspect Restart

```geng
withRestart : Restart -> Child -> Child
```

When the child is started again once it has ended. `Permanent` unless
this says otherwise.

```geng
withShutdown : Int -> Child -> Child
```

How many milliseconds a server, a state machine or a worker is given to stop when its
supervisor stops it, before it is killed: 5000 unless this says otherwise. A
supervisor child is given as long as its own children take.

## Names made up as the program goes

```geng
registry : String -> Child
```

A registry: a table of processes by name, any string, registered locally
under its id, which is a fixed name. A child [`withRegistry`](#withRegistry)
is named in it by its own id, and [`Beam.Registry`](Beam-Registry) finds it.

The registry forgets a process when it ends, and a supervisor that restarts
the child starts it under the same name. A registry that is restarted has
forgotten every name, so it goes before the children it names in a
[`restForOne`](#restForOne) supervisor, which restarts them after it.

```geng
withRegistry : String -> Child -> Child
```

Name a child by its id in the [`registry`](#registry) of that name instead
of registering it locally, so that its id can be any string and costs no atom:
under a dynamic supervisor its id is that string too, where a child without
one is an atom. A server, a state machine, a worker or a tree may be named
so. A dynamic supervisor is always registered locally, since
[`startChild`](#startChild) finds it by its name, and a registry is too.

A second child with the same name in the same registry does not start:
[`startChild`](#startChild) answers `AlreadyStarted`. A server or a state
machine has its name before its `init` runs; a worker or a tree once it has
started.

## Dynamic children

```geng
startChild : String -> Child -> Task StartError Pid
```

Start a child under the dynamic supervisor registered under a name, and
answer its process. The child's id is its own among that supervisor's
children.

```geng
terminateChild : String -> String -> Task x {}
```

Stop the child of that id under the dynamic supervisor of that name, and
remove it. A child that is not there is not an error.

```geng
type StartError
    = NoSupervisor
    | AlreadyStarted
    | StartFailed String
```

Why [`startChild`](#startChild) did not start the child: there is no dynamic
supervisor of that name, a child with that id is already there (or its name
in its registry is another process's), or the child's start failed, as Erlang
prints the reason.

- implicit instances: Eq StartError, Ord StartError, Inspect StartError
