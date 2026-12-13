## Test  (test 5.0.0)

Builds for every target.

Suites of tests: unit tests, tests that are tasks, and fuzz tests.

A suite has a name, its fixtures and its tests, which may be in named groups:

    import Expect
    import Test exposing (Suite)

    suites : Array Suite
    suites =
        [ Test.suite
            { name = "Array"
            , setUpSuite = Test.noSuiteFixture
            , tearDownSuite = Test.noTearDown
            , setUp = Test.noFixture
            , tearDown = Test.noTearDown
            , tests =
                [ Test.group "reverse"
                    [ Test.pure "has no effect on an empty array" <|
                        \_ -> Expect.equal [] (Array.reverse [])
                    , Test.fuzz (Fuzz.array Fuzz.int) "twice is the same" <|
                        \xs -> Expect.equal xs (Array.reverse (Array.reverse xs))
                    ]
                ]
            }
        ]

A test is named in a report, in a selection and in JUnit XML by its suite's
name, its groups' names and its own: `Array / reverse / twice is the same`.
`geng test` runs every module's `suites`; a runner package
(`test-runner-node`, `test-runner-os`, `test-runner-beam`) runs them from a
program of your own.

```geng
type alias Suite =
    Suite
```

Tests with their name and their fixtures, ready to run. A suite's fixture
types are its own, so suites with different ones go in one array.

```geng
suite : { name : String, setUpSuite : Task String suiteFix, tearDownSuite : suiteFix -> Task String {}, setUp : suiteFix -> Task String testFix, tearDown : testFix -> Task String {}, tests : Array (Test testFix) } -> Suite
```

A suite.

  - `setUpSuite` runs once, before the suite's first test, and makes the
    suite's fixture.
  - `setUp` runs before each test, given the suite's fixture, and makes the
    fixture the test is given.
  - `tearDown` runs after each test, given its fixture, whether the test passed
    or not, and `tearDownSuite` after the last.

A set-up that fails is an error of every test it was for, which are not run. A
tear-down that fails is an error of the test, or of the suite, unless the test
had already failed. Each set-up and tear-down has sixty seconds, as a task test
has.

Tests run one after another, in order, and so do suites.

- ownership: may keep a value of type suiteFix twice
- ownership: may keep a value of type testFix twice

```geng
noSuiteFixture : Task String {}
```

A `setUpSuite` for a suite that needs no fixture: it makes `{}`.

```geng
noFixture : suiteFix -> Task String {}
```

A `setUp` for tests that need no fixture: it makes `{}`.

```geng
noTearDown : fixture -> Task String {}
```

A `tearDown` or `tearDownSuite` that does nothing.

## Tests

```geng
type alias Test fix =
    Test fix
```

A test, or a group of them, given the fixture `fix` that its suite's `setUp`
makes: `{}` for a suite that has none.

```geng
test : String -> (fix -> Task String Expectation) -> Test fix
```

A test that is a task: given the fixture, it runs and answers an
expectation. A task that fails is an error of the test, showing what it failed
with. It has sixty seconds, after which it is stopped and is an error;
[`testWith`](#testWith) gives it another deadline.

    Test.test "the clock is past 1970" <| \_ ->
        Time.now
            |> Task.map (\t -> Expect.greaterThan 0 (Time.posixToMillis t))

- ownership: keeps `body` after it returns

```geng
testWith : { deadline : Int } -> String -> (fix -> Task String Expectation) -> Test fix
```

A task test with a deadline of its own, in milliseconds.

- ownership: keeps `body` after it returns

```geng
pure : String -> (fix -> Expectation) -> Test fix
```

A test that is an expectation of the fixture, with no task in it.

    Test.pure "the empty array has length 0" <| \_ ->
        Expect.equal 0 (Array.length [])

A test that crashes, by `Debug.todo`, a match that is not complete or the stack
running out, is an error of the test and not the end of the run.

- ownership: keeps `body` after it returns

```geng
group : String -> Array (Test fix) -> Test fix
```

Tests under a name, which is part of each one's.

    Test.group "Array.reverse"
        [ Test.pure "an empty array" <| \_ -> Expect.equal [] (Array.reverse [])
        , Test.pure "one item" <| \_ -> Expect.equal [ 1 ] (Array.reverse [ 1 ])
        ]

## Fuzz Testing

```geng
fuzz : Inspect a => Fuzzer a -> String -> (a -> Expectation) -> Test fix
```

Take a function that produces a test, and calls it several (usually 100) times, using a randomly-generated input
from a [`Fuzzer`](http://package.elm-lang.org/packages/elm-explorations/test/latest/Fuzz) each time. This allows you to
test that a property that should always be true is indeed true under a wide variety of conditions. The function also
takes a string describing the test.

These are called "[fuzz tests](https://en.wikipedia.org/wiki/Fuzz_testing)" because of the randomness.
You may find them elsewhere called [property-based tests](http://blog.jessitron.com/2013/04/property-based-testing-what-is-it.html),
[generative tests](http://www.pivotaltracker.com/community/tracker-blog/generative-testing), or
[QuickCheck-style tests](https://en.wikipedia.org/wiki/QuickCheck).

    import Test exposing (fuzz)
    import Fuzz exposing (list, int)
    import Expect


    fuzz (list int) "Array.length should never be negative" <|
        -- This anonymous function will be run 100 times, each time with a
        -- randomly-generated fuzzArray value.
        \fuzzArray ->
            fuzzArray
                |> Array.length
                |> Expect.atLeast 0

- ownership: keeps `body` after it returns
- ownership: may call `body` more than once

```geng
fuzz2 : (Inspect a, Inspect b) => Fuzzer a -> Fuzzer b -> String -> (a -> b -> Expectation) -> Test fix
```

Run a [fuzz test](#fuzz) using two random inputs.

This is a convenience function that lets you skip calling [`Fuzz.pair`](Fuzz#pair).

See [`fuzzWith`](#fuzzWith) for an example of writing this using tuples.

    import Test exposing (fuzz2)
    import Fuzz exposing (list, int)


    fuzz2 (list int) int "Array.reverse never influences Array.member" <|
        \nums target ->
            Array.member target (Array.reverse nums)
                |> Expect.equal (Array.member target nums)

```geng
fuzz3 : (Inspect a, Inspect b, Inspect c) => Fuzzer a -> Fuzzer b -> Fuzzer c -> String -> (a -> b -> c -> Expectation) -> Test fix
```

Run a [fuzz test](#fuzz) using three random inputs.

This is a convenience function that lets you skip calling [`Fuzz.triple`](Fuzz#triple).

```geng
fuzzWith : Inspect a => FuzzOptions a -> Fuzzer a -> String -> (a -> Expectation) -> Test fix
```

Run a [`fuzz`](#fuzz) test with the given [`FuzzOptions`](#FuzzOptions).

Note that there is no `fuzzWith2`, but you can always pass more fuzz values in
using [`Fuzz.pair`](Fuzz#pair), [`Fuzz.triple`](Fuzz#triple),
for example like this:

    import Test exposing (fuzzWith)
    import Fuzz exposing (pair, list, int)
    import Expect


    fuzzWith { runs = 4200, distribution = noDistribution }
        (pair (list int) int)
        "Array.reverse never influences Array.member" <|
            \(nums, target) ->
                Array.member target (Array.reverse nums)
                    |> Expect.equal (Array.member target nums)

- ownership: keeps `body` after it returns
- ownership: may call `body` more than once

```geng
type alias FuzzOptions a =
    { runs : Int, distribution : Distribution a }
```

Options [`fuzzWith`](#fuzzWith) accepts.


### `runs`

The number of times to run each fuzz test. (Default is 100.)

    import Test exposing (fuzzWith)
    import Fuzz exposing (list, int)
    import Expect

    fuzzWith { runs = 350, distribution = noDistribution }
        (list int)
        "Array.length should never be negative" <|
        -- This anonymous function will be run 350 times, each time with a
        -- randomly-generated fuzzArray value. (It will always be a list of ints
        -- because of (list int) above.)
        \fuzzArray ->
            fuzzArray
                |> Array.length
                |> Expect.atLeast 0


### `distribution`

A way to report/enforce a statistical distribution of your input values.
(Default is `noDistribution`.)

    import Test exposing (fuzzWith)
    import Test.Distribution
    import Fuzz exposing (list, int)
    import Expect

    fuzzWith
        { runs = 350
        , distribution =
            expectDistribution
                [ ( Test.Distribution.zero, "empty", \xs -> Array.length xs == 0 )
                , ( Test.Distribution.atLeast 10, "3+ items", \xs -> Array.length xs >= 3 )
                ]
        }
        (list int)
        "Sum > Average"
    <|
        \xs ->
            Array.sum xs
                |> Expect.greaterThan (average xs)

```geng
type alias Distribution a =
    Distribution a
```

With `Distribution` you can observe statistics about your fuzz test inputs and
assert that a given proportion of test cases belong to a given class.

  - `noDistribution` opts out of these checks.

  - `reportDistribution` will collect statistics and report them after the test
    runs (both when it passes and fails) and so is mostly useful as a temporary
    setting when creating your fuzzers and tests.

  - `expectDistribution` will collect statistics, but only report them (and fail
    the test) if the `ExpectedDistribution` is not met. Handy for checking your
    fuzzers are giving interesting and relevant inputs to your tests.

```elm
fuzzWith { runs = 10000, distribution = noDistribution }

fuzzWith
    { runs = 10000
    , distribution =
        reportDistribution
            [ ( "fizz", \n -> (n |> modBy 3) == 0 )
            , ( "buzz", \n -> (n |> modBy 5) == 0 )
            , ( "even", \n -> (n |> modBy 2) == 0 )
            , ( "odd", \n -> (n |> modBy 2) == 1 )
            ]
    }

fuzzWith
    { runs = 10000
    , distribution =
        expectDistribution
            [ ( Test.Distribution.atLeast 30, "fizz", \n -> (n |> modBy 3) == 0 )
            , ( Test.Distribution.atLeast 15, "buzz", \n -> (n |> modBy 5) == 0 )
            , ( Test.Distribution.moreThanZero, "fizz buzz", \n -> (n |> modBy 15) == 0 )
            , ( Test.Distribution.zero, "outside range", \n -> n < 1 || n > 20 )
            ]
    }
```

The `a` type variable in `Distribution a` is the same type as your fuzzed type.

For example, if you're fuzzing a String with `Fuzzer String` and want to see
distribution information for values produced by this fuzzer, you need to provide
`String -> Bool` functions to your `reportDistribution` or `expectDistribution` calls,
which will in turn produce a `Distribution String`.

```geng
noDistribution : Distribution a
```

Opts out of the test input distribution checking.

```geng
reportDistribution : Array { label : String, fn : a -> Bool } -> Distribution a
```

Collects statistics and reports them after the test runs (both when it passes
and fails).

```geng
expectDistribution : Array { expectedDistribution : ExpectedDistribution, label : String, fn : a -> Bool } -> Distribution a
```

Collects statistics and makes sure the expected distribution is met.

Fails the test and reports the distribution if the expected distribution is not met.

Uses a statistical test to make sure the distribution doesn't pass or fail the
distribution by accident (a flaky test). Will run more tests than specified with the
`runs` config option if needed.

This has the consequence of running more tests the closer your expected distribution
is to the true distribution. You can thus minimize and speed up this
"making sure" process by requesting slightly less % of your distribution than
needed.

Currently the statistical test is tuned to allow a false positive/negative in
1 in every 10^9 tests.
