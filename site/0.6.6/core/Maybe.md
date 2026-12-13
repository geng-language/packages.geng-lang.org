## Maybe  (core 7.4.2)

Builds for every target.

This library fills a bunch of important niches in Geng. A `Maybe` can help
you with optional arguments, error handling, and records with optional fields.

```geng
type Maybe a
    = Just a
    | Nothing
```

Represent values that may or may not exist. It can be useful if you have a
record field that is only filled in sometimes. Or if a function takes a value
sometimes, but does not absolutely need it.

    -- A person, but maybe we do not know their age.
    type alias Person =
        { name : String
        , age : Maybe Int
        }

    tom =
        { name = "Tom", age = Just 42 }

    sue =
        { name = "Sue", age = Nothing }

- implicit instances: Eq a => Eq (Maybe a), Ord a => Ord (Maybe a)

## Queries

```geng
hasValue : Eq a => a -> Maybe a -> Bool
```

Checks to see if the [Maybe](#Maybe) is `Just`, and that the contained value
equals a provided constant.

    hasValue 5 (Just 5) == True

    hasValue 5 (Just 3) == False

    hasValue 5 Nothing == False

It costs one `==` of the contained value, at its type.

- ownership: takes `value`
- ownership: takes `maybe`

```geng
checkValue : (a -> Bool) -> Maybe a -> Bool
```

Checks to see if the [Maybe](#Maybe) is `Just`, and that the contained value
passes the provided test.

    checkValue isOdd (Just 5) == True

    checkValue isOdd (Just 2) == False

    checkValue isOdd Nothing == False

It costs one call of the test, or O(1) for `Nothing`.

- ownership: takes `maybe` only to hand it to its 1st argument

```geng
keepIf : (a -> Bool) -> Maybe a -> Maybe a
```

Returns `Nothing` if the contained value doesn't pass the given
test.

    keepIf isOdd (Just 5) == Just 5

    keepIf isOdd (Just 2) == Nothing

It costs one call of the test, or O(1) for `Nothing`.

- ownership: takes `maybe`
- ownership: lends `test` its 1st argument to look at

```geng
isJust : Maybe a -> Bool
```

Whether a `Maybe` is a `Just`.

    isJust (Just 3) == True
    isJust Nothing == False

A program reads a `Maybe` with `when`. This is for refinements, where it is
one of core's measures: `Array.first`'s result is refined
`Maybe.isJust r == (Array.length array > 0)`, so a `Nothing` from it says the
array is empty, and an array known not to be empty gives a `Just`.

## Transform

```geng
withDefault : a -> Maybe a -> a
```

Provide a default value, turning an optional value into a normal
value. This comes in handy when paired with functions like
[`Dict.get`](Dict#get) which gives back a `Maybe`.

    withDefault 100 (Just 42) == 42
    
    withDefault 100 Nothing == 100
    
    withDefault "unknown" (Dict.get "Tom" Dict.empty) == "unknown"

It costs O(1).

- ownership: takes `default`
- ownership: takes `maybe`

```geng
withDefaultLazy : ({} -> a) -> Maybe a -> a
```

Same as [withDefault](#withDefault) but the default value is wrapped in
a function. This is useful when computing the default value is expensive, as
you can compute it only when it is required.

In most cases you should use pattern matching or [withDefault](#withDefault) instead.

It costs O(1), and one call of the default's function for `Nothing`.

- ownership: takes `maybe`

```geng
map : (a -> b) -> Maybe a -> Maybe b
```

Transform a `Maybe` value with a given function:

    map sqrt (Just 9) == Just 3

    map sqrt Nothing == Nothing

    map sqrt (String.toFloat "9") == Just 3

    map sqrt (String.toFloat "x") == Nothing

It costs one call of the function, or O(1) for `Nothing`.

- refinement: argument 2 is `maybe`
- refinement: the result `r`: Maybe.isJust r == Maybe.isJust maybe
- ownership: takes `maybe` only to hand it to its 1st argument

```geng
map2 : (a -> b -> value) -> Maybe a -> Maybe b -> Maybe value
```

Apply a function if both arguments are `Just` a value.

    map2 (+) (Just 3) (Just 4) == Just 7

    map2 (+) (Just 3) Nothing == Nothing

    map2 (+) Nothing (Just 4) == Nothing

    map2 (+) (String.toInt "1") (String.toInt "123") == Just 124

    map2 (+) (String.toInt "x") (String.toInt "123") == Nothing

    map2 (+) (String.toInt "1") (String.toInt "1.3") == Nothing

It costs one call of the function, or O(1) when either is `Nothing`.

- ownership: takes `ma` only to hand it to its 1st argument
- ownership: takes `mb` only to hand it to its 1st argument as its 2nd

```geng
map3 : (a -> b -> c -> value) -> Maybe a -> Maybe b -> Maybe c -> Maybe value
```

Apply a function if all three arguments are `Just` a value.

    map3 (+) (Just 3) (Just 4) (Just 3) == Just 10

    map3 (+) (Just 3) Nothing (Just 3) == Nothing

    map3 (+) Nothing (Just 4) (Just 3) == Nothing

    map3 (+) (String.toInt "1") (String.toInt "123") (String.toInt "4") == Just 128

    map3 (+) (String.toInt "x") (String.toInt "123") (String.toInt "4") == Nothing

It costs one call of the function, or O(1) when any is `Nothing`.

- ownership: takes `ma` only to hand it to its 1st argument
- ownership: takes `mb` only to hand it to its 1st argument as its 2nd
- ownership: takes `mc` only to hand it to its 1st argument as its 3rd

```geng
andMap : Maybe a -> Maybe (a -> b) -> Maybe b
```

Combine multiple `Maybe`s. Helpful when [map2](#map2) and [map3](#map3) aren't enough.

    Just (\a b c -> a ++ b ++ c)
        |> andMap (Just "one ")
        |> andMap (Just "more ")
        |> andMap (Just "time")
        == (Just "one more time")

It costs one call of the function, or O(1) when either is `Nothing`.

```geng
andThen : (a -> Maybe b) -> Maybe a -> Maybe b
```

Chain together many computations that may fail. It is helpful to see its
definition:

    andThen : (a -> Maybe b) -> Maybe a -> Maybe b
    andThen callback maybe =
        when maybe is
            Just value ->
                callback value

            Nothing ->
                Nothing

This means we only continue with the callback if things are going well. For
example, say you need to parse some user input as a month:

    parseMonth : String -> Maybe Int
    parseMonth userInput =
        String.toInt userInput
            |> andThen toValidMonth

    toValidMonth : Int -> Maybe Int
    toValidMonth month =
        if 1 <= month && month <= 12 then
            Just month

        else
            Nothing

In the `parseMonth` function, if `String.toInt` produces `Nothing` (because
the `userInput` was not an integer) this entire chain of operations will
short-circuit and result in `Nothing`. If `toValidMonth` results in `Nothing`,
again the chain of computations will result in `Nothing`.

It costs one call of the callback, or O(1) for `Nothing`.

- ownership: takes `maybeValue` only to hand it to its 1st argument

```geng
orElseLazy : ({} -> Maybe a) -> Maybe a -> Maybe a
```

The first that is there: `first` when it holds a value, else what `next`
answers, which is made only then. A grammar's alternatives, each tried when
the one before did not match:

    Date.fromString raw
        |> Maybe.map DateValue
        |> Maybe.orElseLazy (\{} -> Time.fromString raw |> Maybe.map TimeValue)

- ownership: takes `first`
