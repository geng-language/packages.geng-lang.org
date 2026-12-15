## Beam.Table  (beam 0.1.0)

Builds for beam only.

An ETS table whose keys and values are Geng's.

A table is a map from keys to values that any process may read without a
call, which a server's state cannot be: the data a program reads on every
request, kept by the process that writes it. It is Erlang's `set` table, one
value to a key, and its operations are named as `Dict`'s are.

    type alias Hosts =
        Table String Host

    init : Server.Init Hosts
    init =
        Server.initOrStop
            (Table.newNamed "hosts" { access = Table.Protected, readConcurrency = True, writeConcurrency = False }
                |> Task.map Server.Continue
                |> Task.onError (\_ -> Task.succeed Server.Stop)
            )

and any process then reads it:

    Table.named "hosts"
        |> Task.andThen
            (\found ->
                when found is
                    Just hosts ->
                        Table.get "a" hosts

                    Nothing ->
                        Task.succeed Nothing
            )

**A table belongs to the process that runs the task that made it**, and ends
when that process ends, as every ETS table does. That process is the one that
runs the task's tree: a `Beam.Server`'s or a `Beam.StateMachine`'s own, so a
table made in its `init` lasts as long as the server, and a server in an
application's tree makes its tables the application's. A `Task.parallel` child
is a process of its own, so a table it makes ends with the child.

**Who may read and write it** is its [`Access`](#Access), which ETS holds
it to: reading a `Private` table from another process, or writing a
`Protected` one, is a crash that says so, as is using a table whose owner has
ended. Nothing in its type says which process owns it.

**A key and a value leave as their Erlang shapes**, through
`Outbound`, so a row is the tuple `{Key, Value}`: a `Table String Host` whose
`Host` is a record holds `{<<"a">>, #{name => ..., port => ...}}`, which an
Erlang program reads with `ets:lookup/2` as it would its own. **Every key and
value read back is checked** against the type the reader asks for, through
`Inbound`, since a `Public` table is Erlang's to write too, and a table
[`named`](#named) is typed by whoever looks it up: a row that is not one is a
boundary crash naming the operation, rather than a `function_clause` wherever
the value is first used.

**Two keys are the same key when their Erlang shapes are the same term**, which
is `==` for every type but `Float`, whose `0` and `-0` are two keys, and a type
whose `Eq` instance is not structural.

```geng
type Table key value
```

A table of values of type `value` under keys of type `key`: in Erlang,
`{table, Tid}`, or `{table, Name}` for a named table.

```geng
new : Options -> Task x (Table key value)
```

Make a table, owned by the process running this task.

```geng
type alias Options =
    { access : Access, readConcurrency : Bool, writeConcurrency : Bool }
```

How a table is made: its [`Access`](#Access), and ETS's two hints,
`read_concurrency` for a table read by many processes at once and written
seldom, and `write_concurrency` for one many processes write.

```geng
type Access
    = Private
    | Protected
    | Public
```

Which processes may use a table besides its owner, which may always read
and write it: none (`Private`), any to read it (`Protected`), or any to read
and write it (`Public`).

- implicit instances: Eq Access, Ord Access, Inspect Access

```geng
newNamed : String -> Options -> Task NameError (Table key value)
```

Make a table with a name, so that a process that was not handed it can
find it with [`named`](#named). A name is an atom, and an atom is never freed,
so names are fixed ones, not made up as the program goes. The name is free
again once the table's owner ends.

```geng
type NameError
    = NameTaken
    | NotAName
```

Why [`newNamed`](#newNamed) made no table: a table has that name already,
or the string cannot be an atom (longer than 255 characters).

- implicit instances: Eq NameError, Ord NameError, Inspect NameError

```geng
named : String -> Task x (Maybe (Table key value))
```

The table of that name, if there is one. The types are the caller's to
say, and each read checks them. Looking up a name that has never been an atom
answers `Nothing` without making it one.

## Reading and writing

```geng
get : (Outbound key, Inbound value) => key -> Table key value -> Task x (Maybe value)
```

The value under a key, checked against `value`.

- ownership: takes `key`

```geng
member : Outbound key => key -> Table key value -> Task x Bool
```

Whether a key has a value.

- ownership: takes `key`

```geng
count : Table key value -> Task x Int
```

How many keys have a value.

```geng
foldl : (Inbound key, Inbound value) => (key -> value -> acc -> acc) -> acc -> Table key value -> Task x acc
```

Fold over every key and value, each checked, **in no order** a program may
rely on: ETS's own, which a write can change. Other processes may write the
table meanwhile; a key is seen once at most, with the value it had when the
fold reached it.

- ownership: keeps `step` after it returns
- ownership: may call `step` more than once
- ownership: takes `acc`

```geng
set : (Outbound key, Outbound value) => key -> value -> Table key value -> Task x {}
```

Put a value under a key, replacing any there.

- ownership: takes `key`
- ownership: takes `value`

```geng
setIfAbsent : (Outbound key, Outbound value) => key -> value -> Table key value -> Task x Bool
```

Put a value under a key if the key has none, answering whether it did, as
one step that no other process's write comes between: ETS's `insert_new`.

- ownership: takes `key`
- ownership: takes `value`

```geng
remove : Outbound key => key -> Table key value -> Task x {}
```

Take a key's value out, if it has one.

- ownership: takes `key`
