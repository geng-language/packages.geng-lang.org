## Beam.Registry  (beam 0.1.0)

Builds for beam only.

Processes named by any string, for a program with a process per user, per
board or per document.

A name registered with [`Beam.Process.register`](Beam-Process#register) is an
atom, and an atom is never freed, so it suits the fixed names of a program's
parts and not names made up as the program goes. A registry holds those: a
[`Supervisor.registry`](Beam-Supervisor#registry) in the tree, and children
named in it with
[`Supervisor.withRegistry`](Beam-Supervisor#withRegistry).

    Registry.whereis "boards-by-name" "kitchen"
        |> Task.andThen
            (\found ->
                when found is
                    Just board ->
                        Client.call board Board.Snapshot

                    Nothing ->
                        open "kitchen"
                            |> Task.andThen (\board -> Client.call board Board.Snapshot)
            )

A lookup reads the registry's ETS table without a call, so it is cheap
enough for every request. A process that has ended is not found, even in the
moment before the registry has heard. In Erlang the same names are
`{via, geng_registry, {Registry, Name}}`, the registry's name an atom and the
process's a binary, which every OTP behaviour accepts.

```geng
whereis : String -> String -> Task x (Maybe Pid)
```

The process named so in the registry of that name, if there is one. A
registry that is not there finds nothing.

```geng
count : String -> Task x Int
```

How many processes the registry of that name holds: 0 for a registry that
is not there. Like `whereis`, it does not count a process that has ended,
even in the moment before the registry has heard.

It checks every name, without a call: about 6 µs for 200 names, 1 ms for
20,000.
