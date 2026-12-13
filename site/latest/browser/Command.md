## Command  (browser 0.1.0)

Builds for every target.

What a program's `update` asks for besides its next model.

A command is work that runs after `update` answers, each piece in a process
of its own, so a slow one holds up neither the page nor the others. What it
ends with is a message, which comes back to `update`.

```geng
type alias Command msg =
    Command msg
```

Work for after `update`, whose results are `msg`s.

```geng
none : Command msg
```

Nothing to do.

```geng
batch : Array (Command msg) -> Command msg
```

Several commands, each run in a process of its own.

- ownership: may keep a value of type msg twice

```geng
perform : Task Never msg -> Command msg
```

Run a task; its result is the next message.

```geng
map : (a -> b) -> Command a -> Command b
```

Turn a command's messages into another type, so that a part of a program
can have commands of its own, as `Html.map` lets it have a view of its own:

    { model = { model | search = next.model }
    , command = Command.map SearchMsg next.command
    }

A listener's events are turned as they come, until it is removed.

- ownership: may keep a value of type a twice
- ownership: may keep a value of type b twice

## Listeners

There is no `Sub`. A listener is a task that registers on the program's
`Source` and answers a `Listener`, which the program keeps in its model and
removes when it is done listening:

    update msg model =
        when msg is
            StartWatching ->
                { model = model
                , command = Command.listen (Browser.Events.onResize Resized) Watching
                }

            Watching listener ->
                { model = { model | listener = Just listener }, command = Command.none }

            StopWatching ->
                { model = { model | listener = Nothing }
                , command = Maybe.map Command.remove model.listener |> Maybe.withDefault Command.none
                }

            Resized size ->
                ...

A listener the program forgets keeps delivering. The handle arrives one message
after `listen`, so a program that must not start two keeps a state for
"starting".

```geng
type alias Listener =
    Listener
```

A registration on a `Source`, and how to take it back.

```geng
listener : Task Never {} -> Listener
```

A listener that this task removes. A package that delivers events into a
`Source` makes its listeners with this:

    every : Float -> (Time.Posix -> msg) -> Source msg -> Task x Listener
    every interval tagger ticks =
        Time.every interval ticks tagger
            |> Task.map (\timer -> Command.listener (Time.cancel timer))

```geng
listen : (Source msg -> Task Never Listener) -> (Listener -> msg) -> Command msg
```

Start a listener on the program's own `Source`, and hand the program its
handle as a message.

- ownership: keeps `start` after it returns
- ownership: keeps `toMsg` after it returns

```geng
remove : Listener -> Command msg
```

Stop a listener.
