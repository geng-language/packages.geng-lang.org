## Test.Runner  (test 0.1.0)

Builds for every target.

This is an "experts only" module, for a test of a test framework: running
a test's expectations without a runner, and fuzzers outside a fuzz test. A
suite is run by a runner package, `test-runner-node`, `test-runner-os` or
`test-runner-beam`, or by `geng test`.


## Runner

```geng
type alias Runner =
    { run : {} -> Array Expectation, labels : Array String }
```

A test's expectations, not yet evaluated, and its labels: its own name
first, then its groups', innermost first.

```geng
fromTest : Int -> Seed -> Test {} -> Array Runner
```

The tests without a task in them, `pure` and fuzz tests, each as a
`Runner`; a fuzz test is given the seed and the run count. A test that is a task
is left out.

## Expectations

```geng
getFailureReason : Expectation -> Maybe { given : Maybe String, description : String, reason : Reason }
```

Return `Nothing` if the given [`Expectation`](Expect#Expectation) is a [`pass`](Expect#pass).

If it is a [`fail`](Expect#fail), return a record containing the expectation
description, the [`Reason`](Test-Runner-Failure#Reason) the test failed, and the given inputs if
it was a fuzz test. (If it was not a fuzz test, the record's `given` field
will be `Nothing`).

For example:

    getFailureReason (Expect.equal 1 2)
    -- Just { reason = Equal 1 2, description = "Expect.equal", given = Nothing }

    getFailureReason (Expect.equal 1 1)
    -- Nothing

## Distribution

```geng
getDistributionReport : Expectation -> DistributionReport
```

Returns a `DistributionReport` computed for a given test.

## Formatting

```geng
formatLabels : (String -> format) -> (String -> format) -> Array String -> Array format
```

A standard way to format descriptions and test labels, to keep things
consistent across test runner implementations.

The HTML, Node, String, and Log runners all use this.

What it does:

  - drop any labels that are empty strings
  - format the first label differently from the others
  - reverse the resulting list

Example:

    [ "the actual test that failed"
    , "nested description failure"
    , "top-level description failure"
    ]
    |> formatLabels ((++) "↓ ") ((++) "✗ ")

    {-
    [ "↓ top-level description failure"
    , "↓ nested description failure"
    , "✗ the actual test that failed"
    ]
    -}

- ownership: may call `formatDescription` more than once
- ownership: may keep a value of type format twice
- ownership: lends `formatDescription` its 1st argument to look at

## Fuzzers

These functions give you the ability to run fuzzers separate of running fuzz tests.

```geng
type Simplifiable a
```

A `Simplifiable a` is an opaque type that allows you to obtain a value of type
`a` that is simpler than the one you've previously obtained.

```geng
fuzz : Fuzzer a -> Generator (Result String { value : a, simplifiable : Simplifiable a })
```

Given a fuzzer, return a random generator to produce a value and a
Simplifiable. The value is what a fuzz test would have received as input.

Note that fuzzers aren't generated to succeed, which is why this function returns
a Result. The String inside the Err case will contain a failure reason.

- ownership: may keep a value of type a twice

```geng
simplify : (a -> Expectation) -> { value : a, simplifiable : Simplifiable a } -> Maybe { value : a, simplifiable : Simplifiable a }
```

Given a Simplifiable, simplify the value further. Pass your test function to
drive the simplification process: if a simplified value passes the test, it will
be discarded. In this sense, you will get the simplest value that still fails
your test.

- ownership: keeps `getExpectation` after it returns
- ownership: may call `getExpectation` more than once
- ownership: takes its 2nd argument
- ownership: may keep a value of type a twice
- ownership: lends `getExpectation` its 1st argument to look at
