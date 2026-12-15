## Random  (core 0.1.0)

Builds for every target.

This API helps you generate pseudo-random values.

It is an implementation of [Permuted Congruential Generators][pcg]
by M. E. O'Neil. It is not cryptographically secure.

[pcg]: http://www.pcg-random.org/


## Costs

A generator is a function from a `Seed` to a value and the next seed, and a
seed is PCG's two `UInt32` words, so one step of it is a few 32-bit operations
on every target, on plain numbers on JavaScript and not BigInts. The costs
below are per draw, a run of the generator by `step` or `generate`; building a
generator costs O(1) unless its sentence says otherwise.

```geng
type Generator a
```

A `Generator` is a **recipe** for generating random values. For example,
here is a generator for numbers between 1 and 10 inclusive:

    import Random

    oneToTen : Random.Generator Int
    oneToTen =
      Random.int 1 10

Notice that we are not actually generating any numbers yet! We are describing
what kind of values we want. To actually get random values, you run a task
made with the [`generate`](#generate) function:

    newNumber : Task x Int
    newNumber =
      Random.generate oneToTen

Each time you run this task, it runs the `oneToTen` generator and produces a
random integer between one and ten.

**Note 1:** The random `Generator` API is quite similar to the JSON `Decoder` API, which we've inherited from Elm.
Both are building blocks that snap together with `map`, `map2`, etc. You can read
more about JSON decoders [here][json] to see the similarity.

[json]: https://guide.elm-lang.org/interop/json.html

```geng
generate : Generator a -> Task x a
```

Run a generator on a fresh seed from the host's entropy. Say you want to
generate random points:

    import Random

    point : Random.Generator { first : Int, second : Int }
    point =
      Random.pair (Random.int -100 100) (Random.int -100 100)

    newPoint : Task x { first : Int, second : Int }
    newPoint =
      Random.generate point

Each time you run the `newPoint` task, it produces a new 2D point like
`{ first = 57, second = 18 }` or `{ first = -82, second = 6 }`.

Every run takes its own seed, so two runs are independent of each other. To draw
many values from one sequence, take one seed with
[`seedFromEntropy`](#seedFromEntropy) and [`step`](#step) through it.

It costs one read of the host's entropy, `crypto.getRandomValues` on
JavaScript, `getrandom(2)` natively and `crypto:strong_rand_bytes` on the BEAM,
and one draw of the generator.

- ownership: may keep a value of type a twice

```geng
seedFromEntropy : Task x Seed
```

A `Seed` from the host's source of entropy, which is not a generator of its
own: `crypto.getRandomValues` on JavaScript. Both halves of the seed come from
it, the state and the increment that chooses among PCG's independent
sequences, which [`initialSeed`](#initialSeed) fixes.

It costs one read of the host's entropy, `crypto.getRandomValues` on
JavaScript, `getrandom(2)` natively and `crypto:strong_rand_bytes` on the BEAM.

## Primitives

```geng
int : Int -> Int -> Generator Int
```

Generate 32-bit integers in a given range.

    import Random

    singleDigit : Random.Generator Int
    singleDigit =
        Random.int 0 9

    closeToZero : Random.Generator Int
    closeToZero =
        Random.int -5 5

    anyInt : Random.Generator Int
    anyInt =
        Random.int Random.minInt Random.maxInt

This generator *can* produce values outside of the range [[`minInt`](#minInt),
[`maxInt`](#maxInt)] but sufficient randomness is not guaranteed.

It costs O(1) per draw, expected: one step, and another for each rare draw that
falls in the biased remainder of the range.

```geng
float : Float -> Float -> Generator Float
```

Generate floats in a given range.

    import Random

    probability : Random.Generator Float
    probability =
        Random.float 0 1

The `probability` generator will produce values between zero and one with
a uniform distribution. Say it produces a value `p`. We can then check if
`p < 0.4` if we want something to happen 40% of the time.

This becomes very powerful when paired with functions like [`map`](#map) and
[`andThen`](#andThen). Rather than dealing with twenty random float messages
in your `update`, you can build up sophisticated logic in the `Generator`
itself!

It costs O(1) per draw: two steps.

```geng
uniform : a -> Array a -> Generator a
```

Generate values with equal probability. Say we want a random suit for some
cards:

    import Random

    type Suit = Diamond | Club | Heart | Spade

    suit : Random.Generator Suit
    suit =
      Random.uniform Diamond [ Club, Heart, Spade ]

That generator produces all `Suit` values with equal probability, 25% each.

**Note:** Why not have `uniform : Array a -> Generator a` as the API? It looks
a little prettier in code, but it leads to an awkward question. What do you do
with `uniform []`? How can it produce an `Int` or `Float`? The current API
guarantees that we always have *at least* one value, so we never run into that
question!

It costs O(k) to build for k options, and per draw a walk of the options to the
one it picks, O(k) natively and on JavaScript and on the BEAM O(k²) below 64
options and O(k log₃₂ k) above, since each step of the walk there copies or
slices the rest.

- ownership: takes `value`
- ownership: may keep a value of type a twice

```geng
weighted : { weight : Float, value : a } -> Array { weight : Float, value : a } -> Generator a
```

Generate values with a _weighted_ probability. Say we want to simulate a
[loaded die](https://en.wikipedia.org/wiki/Dice#Loaded_dice) that lands
on ⚄ and ⚅ more often than the other faces:

    import Random

    type Face = One | Two | Three | Four | Five | Six

    roll : Random.Generator Face
    roll =
      Random.weighted
        { weight : 10, value : One }
        [ { weight : 10, value : Two }
        , { weight : 10, value : Three }
        , { weight : 10, value : Four }
        , { weight : 20, value : Five }
        , { weight : 40, value : Six }
        ]

So there is a 40% chance of getting `Six`, a 20% chance of getting `Five`, and
then a 10% chance for each of the remaining faces.

**Note:** I made the weights add up to 100, but that is not necessary. I always
add up your weights into a `total`, and from there, the probablity of each case
is `weight / total`. Negative weights do not really make sense, so I just flip
them to be positive.

It costs O(k) to build for k options, and per draw a walk of the options to the
one it picks, O(k) natively and on JavaScript and on the BEAM O(k²) below 64
options and O(k log₃₂ k) above, since each step of the walk there copies or
slices the rest.

- ownership: takes `first`
- ownership: takes `others`
- ownership: may keep a value of type a twice

```geng
constant : a -> Generator a
```

Generate the same value every time.

    import Random

    alwaysFour : Random.Generator Int
    alwaysFour =
        Random.constant 4

It costs O(1) per draw.

- ownership: takes `value`
- ownership: may keep a value of type a twice

## Data Structures

```geng
pair : Generator a -> Generator b -> Generator { first : a, second : b }
```

Generate a pair of random values. A common use of this might be to generate
a point in a certain 2D space:

    import Random

    randomPoint : Random.Generator { first : Float, second : Float }
    randomPoint =
        Random.pair (Random.float -200 200) (Random.float -100 100)

Maybe you are doing an animation with SVG and want to randomly generate some
entities?

It costs a draw of each of the two generators.

```geng
array : Int -> Generator a -> Generator (Array a)
```

Generate an array of random values.

    import Random

    tenFractions : Random.Generator (Array Float)
    tenFractions =
        Random.array 10 (Random.float 0 1)

    fiveGrades : Random.Generator (Array Int)
    fiveGrades =
        Random.array 5 (int 0 100)

If you want to generate an array with a random length, you need to use
[`andThen`](#andThen) like this:

    fiveToTenDigits : Random.Generator (Array Int)
    fiveToTenDigits =
        Random.int 5 10
          |> Random.andThen (\len -> Random.array len (Random.int 0 9))

This generator gets a random integer between five and ten **and then**
uses that to generate a random array of digits.

It costs n draws of the generator, collected in O(n) natively and on JavaScript
and in O(n log₃₂ n) on the BEAM.

## Mapping

```geng
map : (a -> b) -> Generator a -> Generator b
```

Transform the values produced by a generator. For example, we can
generate random boolean values:

    import Random

    bool : Random.Generator Bool
    bool =
      Random.map (\n -> n < 20) (Random.int 1 100)

The `bool` generator first picks a number between 1 and 100. From there
it checks if the number is less than twenty. So the resulting `Bool` will
be `True` about 20% of the time.

You could also do this for lower case ASCII letters:

    letter : Random.Generator Char
    letter =
      Random.map
        (\n -> Maybe.withDefault 'a' (Char.fromCode (n + 97)))
        (Random.int 0 25)

The `letter` generator first picks a number between 0 and 25 inclusive.
It then uses `Char.fromCode` to turn [ASCII codes][ascii] into `Char` values —
which answers a `Maybe`, because not every number is a character, and every one
of these is.

[ascii]: https://en.wikipedia.org/wiki/ASCII#Printable_characters

It costs a draw of the generator and one call of the function.

- ownership: keeps `func` after it returns
- ownership: may call `func` more than once

```geng
map2 : (a -> b -> c) -> Generator a -> Generator b -> Generator c
```

Combine two generators. Maybe we have a space invaders game and want to
generate enemy ships with a random location:

    import Random

    type alias Enemy =
      { health : Float
      , rotation : Float
      , x : Float
      , y : Float
      }

    enemy : Random.Generator Enemy
    enemy =
      Random.map2
        (\x y ->
          { health = 100
          , rotation = 0
          , x = x
          , y = y
          }
        )
        (Random.float 0 100)
        (Random.float 0 100)

Now whenever we run the `enemy` generator we get an enemy with full health,
no rotation, and a random position! Now say we want to start with between
five and ten enemies on screen:

    initialEnemies : Random.Generator (Array Enemy)
    initialEnemies =
      Random.int 5 10
        |> Random.andThen (\num -> Random.array num enemy)

We will generate a number between five and ten, **and then** generate
that number of enemies!

**Note:** Snapping generators together like this is very important! Always
start by with generators for each `type` you need, and then snap them
together.

It costs a draw of each generator and one call of the function.

- ownership: keeps `func` after it returns
- ownership: may call `func` more than once

```geng
map3 : (a -> b -> c -> d) -> Generator a -> Generator b -> Generator c -> Generator d
```

Combine three generators. Maybe you want to make a simple slot machine?

    import Random

    type alias Spin =
      { one : Symbol
      , two : Symbol
      , three : Symbol
      }

    type Symbol = Cherry | Seven | Bar | Grapes

    spin : Random.Generator Spin
    spin =
      Random.map3 (\one two three -> { one = one, two = two, three = three })
        symbol
        symbol
        symbol

    symbol : Random.Generator Symbol
    symbol =
      Random.uniform Cherry [ Seven, Bar, Grapes ]

**Note:** Always start with the types. Make a generator for each thing you need
and then put them all together with one of these `map` functions.

It costs a draw of each generator and one call of the function.

- ownership: keeps `func` after it returns
- ownership: may call `func` more than once

```geng
andMap : Generator a -> Generator (a -> b) -> Generator b
```

Combine any number of generators.

Say you are making game and want to place enemies or terrain randomly. You
_could_ generate a [quadtree](https://en.wikipedia.org/wiki/Quadtree)!

    import Random

    type QuadTree a
      = Empty
      | Leaf a
      | Node { one : QuadTree a, two : QuadTree a, three : QuadTree a, four : QuadTree a }

    quadTree : Random.Generator a -> Random.Generator (QuadTree a)
    quadTree leafGen =
      let
        subQuads =
          Random.lazy (\_ -> quadTree leafGen)
      in
      Random.andThen identity <|
        Random.uniform
          (Random.constant Empty)
          [ Random.map Leaf leafGen
          , Random.constant (\one two three four -> Node { one = one, two = two, three = three, four = four})
              |> Random.andMap subQuad
              |> Random.andMap subQuad
              |> Random.andMap subQuad
              |> Random.andMap subQuad
          ]

We start by creating a `QuadTree` type where each quadrant is either `Empty`, a
Leaf` containing something interesting, or a `Node` with four sub-quadrants.

Next the `quadTree` definition describes how to generate these values. A third
of a time you get an `Empty` tree. A third of the time you get a `Leaf` with
some interesting value. And a third of the time you get a `Node` full of more
QuadTree` values. How are those subtrees generated though? Well, we use our
quadTree` generator!

It costs a draw of each generator and one call of the function.

## Fancy Stuff

```geng
andThen : (a -> Generator b) -> Generator a -> Generator b
```

Generate fancy random values.

We have seen examples of how `andThen` can be used to generate variable length
arrays in the [`array`](#array) and [`map2`](#map2) docs.

Anything you could ever want can be defined using this operator! As one last
example, here is how you can define `map` using `andThen`:

    import Random

    map : (a -> b) -> Random.Generator a -> Random.Generator b
    map func generator =
      generator
        |> Random.andThen (\value -> Random.constant (func value))

It costs a draw of the first generator, one call of the callback, and a draw of
the generator it answers.

- ownership: keeps `callback` after it returns
- ownership: may call `callback` more than once

```geng
lazy : ({} -> Generator a) -> Generator a
```

Helper for defining self-recursive generators. Say we want to generate a
random number of probabilities:

    import Random

    probabilities : Random.Generator (Array Float)
    probabilities =
      Random.andThen identity <|
        Random.uniform
          (Random.constant [])
          [ Random.map2 (::)
              (Random.float 0 1)
              (Random.lazy (\_ -> probabilities))
          ]

In 50% of cases we end the array. In 50% of cases we generate a probability and
add it onto a random number of probabilities. The `lazy` call is crucial
because it means we do not unroll the generator unless we need to.

This is a pretty subtle issue, so I recommend reading more about it
[here](https://elm-lang.org/0.19.0/bad-recursion)!

**Note:** You can delay evaluation with `andThen` too. The thing that matters
is that you have a function call that delays the creation of the generator!

It costs one call of the callback at each draw, and a draw of the generator it
answers.

- ownership: keeps `callback` after it returns
- ownership: may call `callback` more than once

## Constants

```geng
maxInt : Int
```

The underlying algorithm works well in a specific range of integers.
It can generate values outside of that range, but they are “not as random”.

The `maxInt` that works well is `2147483647`.

It costs O(1): it is a constant.

```geng
minInt : Int
```

The underlying algorithm works well in a specific range of integers.
It can generate values outside of that range, but they are “not as random”.

The `minInt` that works well is `-2147483648`.

It costs O(1): it is a constant.

## Generate Values Manually

```geng
type Seed
```

Maybe you do not want to use [`generate`](#generate) for some reason? Maybe
you need to be able to exactly reproduce a sequence of random values?

In that case, you can work with a `Seed` of randomness and [`step`](#step) it
forward by hand.

```geng
step : Generator a -> Seed -> { value : a, seed : Seed }
```

So you need _reproducible_ randomness for some reason.

This `step` function lets you use a `Generator` without a task. It is a
normal Geng function. Same input, same output! So to get a 3D point you could
say:

    import Random

    type alias Point3D = { x : Float, y : Float, z : Float }

    makePoint3D : Float -> Float -> Float -> Point3D
    makePoint3D x y z =
      { x = x, y = y, z = z }

    point3D : Random.Seed -> { value : Point3D, seed : Random.Seed }
    point3D seed0 =
      let
        { value = x, seed = seed1 } = Random.step (Random.float 0 100) seed0
        { value = y, seed = seed2 } = Random.step (Random.float 0 100) seed1
        { value = z, seed = seed3 } = Random.step (Random.float 0 100) seed2
      in
        { value = makePoint3D x y z, seed = seed3 }

Notice that we use different seeds on each line! If we instead used `seed0`
for everything, the `x`, `y`, and `z` values would always be exactly the same!
Same input, same output!

Threading seeds around is not super fun, so if you really need this, it is
best to build your `Generator` like normal and then just `step` it all at
once at the top of your program.

It costs one draw of the generator.

```geng
initialSeed : UInt32 -> Seed
```

Create a `Seed` for _reproducible_ randomness.

    import Random

    seed0 : Random.Seed
    seed0 =
      Random.initialSeed (42 : UInt32)

If you hard-code your `Seed` like this, every run will be the same. This can
be useful if you are testing a game with randomness and want it to be easy to
reproduce past games.

In practice, when the runs should differ, get the seed from
[`seedFromEntropy`](#seedFromEntropy) instead.

It costs O(1): two steps.

```geng
independentSeed : Generator Seed
```

A generator that produces a seed that is independent of any other seed in
the program. These seeds will generate their own unique sequences of random
values. They are useful when you need an unknown amount of randomness *later*
but can request only a fixed amount of randomness *now*.

The independent seeds are extremely likely to be distinct for all practical
purposes. However, it is not proven that there are no pathological cases.

It costs O(1) per draw: three steps.
