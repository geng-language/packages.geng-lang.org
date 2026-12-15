## Test.Scaling  (test 0.1.0)

Builds for every target.

Hold a function to how its work grows: linear, n log n or quadratic.

A test measures the function at three or more sizes, each a few times the
last, and expects a growth:

    import Task
    import Test
    import Test.Scaling as Scaling

    Test.test "words is linear" <| \_ ->
        Scaling.measure [ 10000, 40000, 160000 ] (Scaling.pure (\n -> String.words (String.repeat n "ab ")))
            |> Task.map (Scaling.expect Scaling.Linear)

What is measured is [`Process.work`](Process#work): reductions on the BEAM,
and the process's CPU time natively and on JavaScript, read before and after
each size. It is counted rather than timed, so a test does not fail because
something else ran at the same time; it still needs sizes large enough that
each point is more than a few milliseconds of work.

```geng
type Growth
    = Linear
    | NLogN
    | Quadratic
```

How a function's work is expected to grow with its size.

- implicit instances: Eq Growth, Ord Growth, Inspect Growth

```geng
type alias Point =
    { size : Int, work : Int64 }
```

The work one size took, in [`Process.work`](Process#work)'s units.

```geng
measure : Array Int -> (Int -> Task x a) -> Task x (Array Point)
```

Run a task at each size, one after another, and answer the work each
took. The task is run between two reads of `Process.work`, so all of its work
is counted and none of the next size's.

- ownership: keeps `run` after it returns
- ownership: may call `run` more than once

```geng
pure : (Int -> a) -> Int -> Task x a
```

A function that is not a task, made one for [`measure`](#measure). It is
called when the task runs, between the two reads, and not before.

- ownership: keeps `f` after it returns

```geng
expect : Growth -> Array Point -> Expectation
```

Expect the points to grow no faster than the growth.

Each step from one point to the next is held to a bound: 1.5 times the step
the growth predicts for the two sizes, which for sizes four apart is 6 for
linear, 7 for n log n and 24 for quadratic. One step past its bound can be
noise; the expectation fails when two steps in a row are past it.
