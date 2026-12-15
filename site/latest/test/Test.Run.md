## Test.Run  (test 0.1.0)

Builds for every target.

What a test runner is made of. A runner package (`test-runner-node`,
`test-runner-os`, `test-runner-beam`) does only what its platform must: read
the arguments, say whether standard output takes color, write a file, set the
exit status. This module does the rest, the same on every platform.

A runner takes these arguments:

    -v, --verbose       a line for each test, with its time
    -l, --list          list the selected tests' qualified names, and run nothing
    --junit-xml PATH    write the results as JUnit XML
    --json              write the run as events, one JSON object a line
    --seed N            the run's fuzz seed (a run says which it used)
    --fuzz N            how many inputs a fuzz test tries (100)
    -h, --help          say this
    PATTERN...          run the tests a glob matches

A pattern is matched with a test's qualified name, `Suite / group / test`, and
with each name above it, so `"Dict"` selects the suite `Dict` and
`"Dict / insert*"` its groups and tests whose names start `insert`. `*` matches
any characters and `?` one.

```geng
type alias Options =
    { patterns : Array String, verbose : Bool, list : Bool, junitXml : Maybe String, json : Bool, seed : Maybe Int, runs : Int, help : Bool }
```

A runner's arguments, parsed.

```geng
parse : Array String -> Result String Options
```

Read a runner's arguments, or say what is wrong with them. Everything after
`--` is a pattern.

```geng
usage : String
```

What `--help` writes.

```geng
type alias Platform =
    { useColor : Bool, writeFile : Maybe (String -> String -> Task String {}), scope : Task Never TestResult -> Task Never TestResult }
```

What only the platform can do.

  - `useColor`: whether standard output is a terminal that takes color, and
    `NO_COLOR` is not set.
  - `writeFile`: write a file, given its path and text, or `Nothing` when the
    program has no permission to, so that `--junit-xml` stops the run.
  - `scope`: run a test, with its set-up and tear-down, inside what the
    platform gives each test (on the BEAM, a supervisor that what it starts runs
    under, stopped when it has ended), or as it is.

```geng
type Ending
    = TestsFailed
    | Stopped String
```

How a run that did not succeed ended: a selected test failed or erred, or
the run was stopped, with what to say.

- implicit instances: Eq Ending, Ord Ending, Inspect Ending

```geng
execute : Platform -> { suites : Array Suite, globalSetUp : Task String {}, globalTearDown : Task String {} } -> Options -> Task Ending {}
```

A run: the help, the list, or the global set-up, the selected tests with
their report written as they end, the JUnit file, and the global tear-down.

```geng
type alias TestResult =
    TestResult
```

A test's result, as a platform's `scope` is given it.

```geng
names : Array Suite -> Array String
```

Every test's qualified name, in the order they run.

```geng
matches : String -> String -> Bool
```

Whether a glob matches a name: `*` is any characters, `?` one, and the rest
is itself.

## Running a suite inside a test

```geng
type Outcome
    = Passed
    | Failed String
    | Errored String
```

A test's outcome, for a test of a test framework or of a runner.

- implicit instances: Eq Outcome, Ord Outcome, Inspect Outcome

```geng
type alias Ran =
    { suite : String, tests : Array { name : String, outcome : Outcome }, suiteError : Maybe String }
```

What [`runSuite`](#runSuite) answers: each selected test's name inside the
suite and its outcome, in order, and what failed that was no one test's.

```geng
runSuite : (String -> Bool) -> Suite -> Task Never Ran
```

Run a suite's tests that a predicate of their qualified names selects, with
fuzz seed 0, writing nothing.

- ownership: keeps `selected` after it returns
