## Test.Runner.Node  (test-runner-node 0.1.0)

Builds for js, wasm only, because it names FileSystem, FileSystem.Path, Internal.Host, Node, Terminal.

Run test suites on Node and write the results to the terminal.

    main : Task Never {}
    main =
        Node.getEnvironment
            |> Task.andThen (\env -> Test.Runner.Node.run env (Test.Dict.suites ++ Test.Array.suites))

The program takes [`Test.Run`](Test-Run)'s arguments: `-v`, `-l`,
`--junit-xml PATH`, `--json`, `--seed N`, `--fuzz N` and patterns that select
tests by name. It ends with status 0 when every selected test passed, 1 when one
did not, and 2 when the arguments were wrong. Colors are used when standard
output is a terminal and `NO_COLOR` is not set.

```geng
run : Environment -> Array Suite -> Task Never {}
```

Run suites that need no permission, with the program's arguments.
`--junit-xml` needs one: [`runWith`](#runWith) gives it.

```geng
runWith : Environment -> { init : Task Never perms, fileSystem : perms -> Maybe Permission, globalSetUp : perms -> Task String {}, globalTearDown : perms -> Task String {}, suites : perms -> Array Suite } -> Task Never {}
```

Run suites that need permissions.

`init` answers the permissions the tests need. It is written in the
application, which is where a permission may be acquired: a package may not
acquire one (geng-lang `m1b-source.md` D258).

    Test.Runner.Node.runWith env
        { init = FileSystem.initialize |> Task.map (\fs -> { fs = fs })
        , fileSystem = \perms -> Just perms.fs
        , globalSetUp = \_ -> Task.succeed {}
        , globalTearDown = \_ -> Task.succeed {}
        , suites = \perms -> [ Files.suite perms.fs ]
        }

`fileSystem` picks the permission `--junit-xml` writes with, or `Nothing`, when
`--junit-xml` stops the run, saying so. `globalSetUp` runs before the first
suite and `globalTearDown` after the last.

- ownership: may keep a value of type perms twice
