## Test.Runner.Beam  (test-runner-beam 0.1.0)

Builds for beam only, because it names Beam.

Run test suites on the BEAM and write the results to the console.

    main : Task Never {}
    main =
        Beam.getEnvironment
            |> Task.andThen (\env -> Test.Runner.Beam.run env (Test.Dict.suites ++ Test.Array.suites))

The program takes [`Test.Run`](Test-Run)'s arguments: `-v`, `-l`, `--json`,
`--seed N`, `--fuzz N` and patterns that select tests by name. It ends with
status 0 when every selected test passed, 1 when one did not, and 2 when the
arguments were wrong. It writes without color. `--junit-xml` stops the run,
saying so, since the `beam` runtime has no file system yet.

A `pure` or fuzz test runs in an Erlang process of its own whose heap is
bounded, since a BEAM process has no stack limit and a recursion that does not
end would otherwise grow until the machine has no memory. A test that passes the
limit is an error, saying so.

Each test, with its set-up and tear-down, has a supervisor of its own, which
[`Test.Beam.start`](Test-Beam#start) starts processes under, and which is
stopped, with them, when the test has ended.

```geng
run : Environment -> Array Suite -> Task Never {}
```

Run suites, with a heap of 256 MB for each test.

```geng
runWith : Environment -> { init : Task Never perms, globalSetUp : perms -> Task String {}, globalTearDown : perms -> Task String {}, suites : perms -> Array Suite } -> Task Never {}
```

Run suites that need what `init` answers, with a global set-up before the
first suite and a global tear-down after the last.

- ownership: may keep a value of type perms twice

```geng
type alias Options =
    { heapLimit : Int }
```

What a run can be given besides its arguments.

  - `heapLimit` is the most memory, in megabytes, the process a `pure` or fuzz
    test runs in may hold, its stack included. A suite whose tests need more
    raises it.

```geng
runWithOptions : Options -> Environment -> { init : Task Never perms, globalSetUp : perms -> Task String {}, globalTearDown : perms -> Task String {}, suites : perms -> Array Suite } -> Task Never {}
```

[`runWith`](#runWith), with the options given.

- ownership: may keep a value of type perms twice
