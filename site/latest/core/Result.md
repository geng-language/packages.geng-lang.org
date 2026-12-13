## Result  (core 7.4.2)

Builds for every target.

A `Result` is the result of a computation that may fail. This is a great
way to manage errors in Geng.

```geng
type Result error value
    = Ok value
    | Err error
```

A `Result` is either `Ok` meaning the computation succeeded, or it is an
`Err` meaning that there was some failure.

- implicit instances: (Eq error, Eq value) => Eq (Result error value), (Ord error, Ord value) => Ord (Result error value)

## Query

```geng
hasValue : Eq a => a -> Result x a -> Bool
```

If the result is `Ok` check if the contained value matches the provided value.

    Result.hasValue 123 (Ok 123) == True

    Result.hasValue 123 (Ok 5) == False
    
    Result.hasValue 123 (Err "failed") == False

It costs one `==` of the contained value, at its type.

- ownership: takes `value`
- ownership: takes `result`

```geng
checkValue : (a -> Bool) -> Result x a -> Bool
```

If the result is `Ok` check if the contained value passes the provided test.

    Result.checkValue isOdd (Ok 5) == True

    Result.checkValue isOdd (Ok 12) == False
    
    Result.checkValue isOdd (Err "failed") == False

It costs one call of the test, or O(1) for an `Err`.

- ownership: takes `result` only to hand it to its 1st argument

```geng
isOk : Result x a -> Bool
```

Whether a `Result` is an `Ok`.

    isOk (Ok 3) == True
    isOk (Err "no") == False

A program reads a `Result` with `when`. This is for refinements, where it is
one of core's measures, as [`Maybe.isJust`](Maybe#isJust) is.

```geng
firstOk : Array (Result x a) -> Maybe a
```

Returns the first `Ok` value in an `Array` of `Result`s.

    Result.firstOk [ Ok 5, Err 0, Ok 10 ] == Just 5

    Result.firstOk [ Err 0, Err 1 ] == Nothing

It costs one look at each result up to the first `Ok`, O(n) when there is none.

- ownership: may keep a value of type x twice
- ownership: may keep a value of type a twice

```geng
allOk : Array (Result err ok) -> Result (Array err) (Array ok)
```

Convert an `Array` of `Result err ok` to `Result (Array err) (Array ok)`. You'll only
receive an `Ok` if there are no `Err` values in the `Array`.

    Result.allOk [ Ok 5, Err 0, Ok 10 ] == Err [ 0 ]

    Result.allOk [ Ok 0, Ok 1 ] == Ok [ 0, 1 ]

It costs O(n): one pass to collect the errors and, when there are none, a
second to collect the values.

```geng
sequence : Array (Result err ok) -> Result err (Array ok)
```

Convert an `Array` of `Result err ok` to `Array ok`. You'll only
receive an `Ok` if there are no `Err` values in the `Array`. If an `Err` is present,
you'll receive the first one.

    Result.sequence [ Ok 5, Err 0, Ok 10 ] == Err 0

    Result.sequence [ Ok 0, Ok 1 ] == Ok [ 0, 1 ]

It costs O(n): one pass collecting the values into an `Array.Builder`, which
stops at the first `Err`.

- ownership: answers a borrow of `results`
- ownership: may keep a value of type ok twice

```geng
sequenceMap : (a -> Result err ok) -> Array a -> Result err (Array ok)
```

Apply a function that may fail to each element of an `Array`, in order, and
collect what it answers. You'll only receive an `Ok` if every call answers
`Ok`; otherwise you receive the first `Err`, and the elements after it are not
looked at.

    Result.sequenceMap String.toInt [ "1", "2", "3" ] == Ok [ 1, 2, 3 ]

    Result.sequenceMap String.toInt [ "1", "two", "3" ] == Err ...

It is `sequence (Array.map fn array)` without the array in between, and it is
the fold to reach for when each step of a fold over a `Result` would push
onto the array it is handed: the answers are collected in an `Array.Builder`,
so it takes time linear in the length of the array. To add several elements
for each, answer an `Array` and `Array.flatten` the result.

It costs one call of the function for each element up to the first `Err`,
collected into an `Array.Builder`, so O(n) in all.

- ownership: may call `fn` more than once
- ownership: lends `fn` its 1st argument to look at

## Mapping

```geng
map : (a -> value) -> Result x a -> Result x value
```

Apply a function to a result. If the result is `Ok`, it will be converted.
If the result is an `Err`, the same error value will propagate through.

    map sqrt (Ok 4.0) == Ok 2.0

    map sqrt (Err "bad input") == Err "bad input"

It costs one call of the function, or O(1) for an `Err`.

- ownership: takes `ra`

```geng
map2 : (a -> b -> value) -> Result x a -> Result x b -> Result x value
```

Apply a function if both results are `Ok`. If not, the first `Err` will
propagate through.

    map2 max (Ok 42) (Ok 13) == Ok 42

    map2 max (Err "x") (Ok 13) == Err "x"

    map2 max (Ok 42) (Err "y") == Err "y"

    map2 max (Err "x") (Err "y") == Err "x"

This can be useful if you have two computations that may fail, and you want
to put them together quickly.

It costs one call of the function, or O(1) when either is an `Err`.

- ownership: takes `ra`
- ownership: takes `rb`

```geng
map3 : (a -> b -> c -> value) -> Result x a -> Result x b -> Result x c -> Result x value
```

Apply a function if three results are `Ok`. If not, the first `Err` will
propagate through.

    map3 (+) (Ok 1) (Ok 3) (Ok 5) == Ok 9

    map3 (+) (Err "x") (Ok 3) (Ok 5) == Err "x"

    map3 (+) (Ok 1) (Err "y") (Ok 5) == Err "y"

This can be useful if you have three computations that may fail, and you want
to put them together quickly.

It costs one call of the function, or O(1) when any is an `Err`.

- ownership: takes `ra`
- ownership: takes `rb`
- ownership: takes `rc`

```geng
andMap : Result x a -> Result x (a -> b) -> Result x b
```

This function lets you map over multiple values. Useful when [map2](#map2) and [map3](#map3)
aren't enough.

    Ok (\one two three four -> one + two + three + four)
        |> andMap (Ok 1)
        |> andMap (Ok 2)
        |> andMap (Ok 3)
        |> andMap (Ok 4)
        == Ok 10

It costs one call of the function, or O(1) when either is an `Err`.

## Chaining

```geng
andThen : (a -> Result x b) -> Result x a -> Result x b
```

Chain together a sequence of computations that may fail. It is helpful
to see its definition:

    andThen : (a -> Result e b) -> Result e a -> Result e b
    andThen callback result =
        when result is
            Ok value ->
                callback value

            Err msg ->
                Err msg

This means we only continue with the callback if things are going well. For
example, say you need to use (`toInt : String -> Result String Int`) to parse
a month and make sure it is between 1 and 12:


    toValidMonth : Int -> Result String Int
    toValidMonth month =
        if month >= 1 && month <= 12 then
            Ok month

        else
            Err "months must be between 1 and 12"

    toMonth : String -> Result String Int
    toMonth rawString =
        toInt rawString
            |> andThen toValidMonth

    -- toMonth "4" == Ok 4
    -- toMonth "9" == Ok 9
    -- toMonth "a" == Err "cannot parse to an Int"
    -- toMonth "0" == Err "months must be between 1 and 12"

This allows us to come out of a chain of operations with quite a specific error
message. It is often best to create a custom type that explicitly represents
the exact ways your computation may fail. This way it is easy to handle in your
code.

It costs one call of the callback, or O(1) for an `Err`.

- ownership: takes `result`

```geng
onError : (a -> Result b x) -> Result a x -> Result b x
```

This is similar to [andThen](#andThen) but the callback is triggered when
the `Result` is an `Err` value. This gives you the option of dealing with errors
in a chain.

    toInt "a"
        |> onError (\_msg -> Ok 1) -- defaulting to first month of the year
        |> andThen toValidMonth

It costs one call of the callback, or O(1) for an `Ok`.

- ownership: takes `result`

## Handling Errors

```geng
withDefault : a -> Result x a -> a
```

If the result is `Ok` return the value, but if the result is an `Err` then
return a given default value. The following examples try to parse integers.

    Result.withDefault 0 (Ok 123) == 123

    Result.withDefault 0 (Err "no") == 0

It costs O(1).

- ownership: takes `def`
- ownership: takes `result`

```geng
withDefaultLazy : ({} -> a) -> Result x a -> a
```

Same as [withDefault](#withDefault) but the default value is provided by a function.
This lets you avoid computing the default value if it isn't necessary.

It costs O(1), and one call of the default's function for an `Err`.

- ownership: takes `result`

```geng
toMaybe : Result x a -> Maybe a
```

Convert to a simpler `Maybe` if the actual error message is not needed or
you need to interact with some code that primarily uses maybes.

    parseInt : String -> Result ParseError Int

    maybeParseInt : String -> Maybe Int
    maybeParseInt string =
        toMaybe (parseInt string)

It costs O(1).

- ownership: takes `result`

```geng
fromMaybe : x -> Maybe a -> Result x a
```

Convert from a simple `Maybe` to interact with some code that primarily
uses `Results`.

    parseInt : String -> Maybe Int

    resultParseInt : String -> Result String Int
    resultParseInt string =
        fromMaybe ("error parsing string: " ++ toString string) (parseInt string)

It costs O(1).

- ownership: takes `err`
- ownership: takes `maybe`

```geng
mapError : (x -> y) -> Result x a -> Result y a
```

Transform an `Err` value. For example, say the errors we get have too much
information:

    parseInt : String -> Result ParseError Int

    type alias ParseError =
        { message : String
        , code : Int
        , position : (Int,Int)
        }

    mapError .message (parseInt "123") == Ok 123
    mapError .message (parseInt "abc") == Err "char 'a' is not a number"

It costs one call of the function, or O(1) for an `Ok`.

- ownership: takes `result`
