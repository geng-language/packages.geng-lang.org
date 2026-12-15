## Beam.StateMachine  (beam 0.1.0)

Builds for every target.

A `gen_statem` whose callbacks are Geng, for a
[`Beam.Supervisor`](Beam-Supervisor) tree to start as it starts a
[`Server.Spec`](Beam-Server#Spec).

A state machine is a server whose state is a value it switches on. It is
handed every event through one function, `handle`, with the state and the
machine's data, and answers what comes next and a list of actions:

    handle : Event Request Command Poke -> Door -> Data -> Task Never { actions : Array (Action String), next : Next Door Data }
    handle event door data =
        when { event = event, door = door } is
            { event = Call Status, door = Open } ->
                Task.succeed { actions = [ Reply "open" ], next = Stay data }

            { event = StateTimeout, door = Open } ->
                Task.succeed { actions = [], next = GoTo { data = data, state = Locked } }

            ...

The state is any Geng value, and the machine's states are usually a custom
type of their own (`gen_statem`'s `handle_event_function` mode). **The state
has changed when the new one is a different term**: that is when a
[`withEnter`](#withEnter) callback runs, a state timeout is cancelled, and
postponed events are handed in again. `GoTo` the same state is `Stay`.

A variant has one parameter at most, so `GoTo` and `TimeoutAfter` take a
record.

**Events** are a call, a cast and a message, each checked against its type
through `Inbound` as a server's are, so a term that is not one is a boundary
crash naming the machine, and the timeouts the machine set itself. A machine
that takes no casts can say so with `Never`, and a cast then crashes it; one
that takes any message at all can type its messages as a `Handle`.

**A call is answered by a [`Reply`](#Action) action**, while that call is
the event being handled. An event that is postponed is handed in again after
the next state change, and a call can be answered then. A call that is never
answered times its caller out. Replying when no call is being handled, or
twice to one, stops the machine with an error saying so.

**Calling it** is calling a `gen_server`: `gen_statem:call` and
`gen_server:call` send the same message, so [`Beam.Client`](Beam-Client)
calls and casts a state machine as it does a server, and an Erlang caller uses
either module's `call`.

Every callback is a `Task Never`, run to its answer in the machine's
own process, one callback at a time, and cancelled with its release handlers
run when the machine's supervisor shuts it down in the middle of one. The
machine traps exits for that alone: any other linked process's abnormal exit
stops it with that reason, and a normal one is ignored, as for a server. A
`'DOWN'` for a watch `Beam.Process.monitorMessage` made is the message it
stands for.

**Timeouts** are `gen_statem`'s three kinds. A state timeout is cancelled by
a change of state; an event timeout by any event at all, a call to read the
state among them; a named timeout only by setting it again or
[`CancelTimeout`](#Action). A name is an atom, and an atom is never freed, so
names are fixed ones, not made up as the program goes. A time of nought or
less fires as soon as nothing else is waiting.

**When the machine stops**, by `Stop`, a crash or its supervisor, what it
held goes as a server's does (`Beam.Server`, "When a server stops"), and
[`withRelease`](#withRelease) is its work on the way out. `Stop` stops it with
reason `normal`, after the call being handled is answered if a `Reply` says
so, so a `transient` child is not restarted; the other actions answered with
`Stop` are not carried out.

**Across an upgrade** a machine is a server (`Beam.Server.spec`): its state
and data, as the record `{ data : data, state : state }`, are kept when the
new build's types hold them, made with [`withMigration`](#withMigration)
when they do not, and started again otherwise.

```geng
type Spec state data
```

A state machine as a value: its first state and data, and how it handles
an event, for [`Beam.Supervisor.stateMachine`](Beam-Supervisor#stateMachine)
to start.

```geng
spec : (Inbound call, Inbound cast, Migrate data, Inbound info, Outbound reply, Migrate state) => { init : Task Never { data : data, state : state }, handle : Event call cast info -> state -> data -> Task Never { actions : Array (Action reply), next : Next state data } } -> Spec state data
```

A machine's first state and data, and how it handles every event in every
state.

    lock : StateMachine.Spec Door Data
    lock =
        StateMachine.spec { init = Task.succeed { state = Locked, data = empty }, handle = handle }

**What Erlang sends it is checked**, as a server's is: a call's
request against `call`, a cast against `cast`, and a message against `info`,
and a reply leaves through `Outbound`, so a `Dict` in it goes out as an Erlang
map.

```geng
withEnter : (state -> state -> data -> Task Never { actions : Array (Action Never), data : data }) -> Spec state data -> Spec state data
```

Run this whenever the machine enters a state, with the state it left and
the one it entered, and when it starts, with its first state as both. It is
where a state's timeout is usually set:

    enter : Door -> Door -> Data -> Task Never { actions : Array (Action Never), data : Data }
    enter _ door data =
        when door is
            Open ->
                Task.succeed { actions = [ StateTimeoutAfter 5000 ], data = data }

            Locked ->
                Task.succeed { actions = [], data = { data | entered = "" } }

It cannot change the state, and there is no call to answer, so its actions
cannot hold a `Reply`; a `Postpone` there stops the machine with an error
saying so, as `gen_statem` would.

- ownership: keeps `entered` after it returns
- ownership: may call `entered` more than once

```geng
withRelease : ({ data : data, state : state } -> Task Never {}) -> Spec state data -> Spec state data
```

Run this with the machine's state and data when it stops, before its
process exits, as [`Beam.Server.withRelease`](Beam-Server#withRelease) does
for a server: at every stop but a kill, within the child's shutdown
time, and not told why it stopped.

- ownership: keeps `finish` after it returns

```geng
withMigration : Migrate old => (old -> Task Never { data : data, state : state }) -> Spec state data -> Spec state data
```

How to make this build's state and data from what an earlier build left,
when an upgrade finds they are not this build's, as
[`Beam.Server.withMigration`](Beam-Server#withMigration) does for a server.
`old` is the record `{ data : OldData, state : OldState }`, the earlier
build's two types declared again here. As there, it runs only when this
build's types cannot hold what the earlier build left, so a change of meaning
is a change of type.

- ownership: keeps `make` after it returns
- ownership: may call `make` more than once

```geng
type Event call cast info
    = Call call
    | Cast cast
    | Info info
    | StateTimeout
    | EventTimeout
    | Timeout String
```

What the machine is handed: a call, a cast or a message, or one of the
timeouts it set. A named timeout carries its name.

- implicit instances: (Eq call, Eq cast, Eq info) => Eq (Event call cast info), (Ord call, Ord cast, Ord info) => Ord (Event call cast info), (Inspect call, Inspect cast, Inspect info) => Inspect (Event call cast info)

```geng
type Action reply
    = Reply reply
    | Postpone
    | StateTimeoutAfter Int
    | EventTimeoutAfter Int
    | TimeoutAfter { milliseconds : Int, name : String }
    | CancelTimeout String
```

What the machine does besides changing its state, in order.

  - `Reply` answers the call being handled.
  - `Postpone` hands this event in again after the next state change.
  - `StateTimeoutAfter` sets the state timeout, in milliseconds, replacing
    one already set; a change of state cancels it.
  - `EventTimeoutAfter` sets the event timeout; any event cancels it.
  - `TimeoutAfter` sets the timeout of that name, replacing one already set.
  - `CancelTimeout` cancels the timeout of that name, if it is set.

- implicit instances: Eq reply => Eq (Action reply), Ord reply => Ord (Action reply), Inspect reply => Inspect (Action reply)

```geng
type Next state data
    = Stay data
    | GoTo { data : data, state : state }
    | Stop
```

What comes after an event: the same state with this data, another state,
or the machine stops with reason `normal`.

- implicit instances: (Eq data, Eq state) => Eq (Next state data), (Ord data, Ord state) => Ord (Next state data), (Inspect data, Inspect state) => Inspect (Next state data)
