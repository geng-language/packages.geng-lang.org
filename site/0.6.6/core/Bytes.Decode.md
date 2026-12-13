## Bytes.Decode  (core 7.4.2)

Builds for every target.

Functions for creating things from a sequence of bytes.

## Costs

A `Decoder` is a function from the bytes and an offset to a value and the next
offset, so the costs stated are those of running it: a number reads its fixed
width in O(1), [`bytes`](#bytes) answers a view in O(1), and
[`string`](#string) checks its bytes in O(n). The combinators add O(1) to the
decoders they run. A byte is read in O(1) on every target: `getUint8` on a
`DataView` on JavaScript, an index into the bytes natively, `binary:at` on the
BEAM. Each cost is per call, n being the number of bytes read.

```geng
type Decoder a
```

Describes how to turn a sequence of bytes into a nice Geng value.

```geng
decode : Decoder a -> Bytes -> Maybe a
```

Turn a sequence of bytes into a nice Geng value.

    -- decode (unsignedInt16 BE) <0007> == Just 7
    -- decode (unsignedInt16 LE) <0700> == Just 7
    -- decode (unsignedInt16 BE) <0700> == Just 1792
    -- decode (unsignedInt32 BE) <0700> == Nothing

The `Decoder` specifies exactly how this should happen. This process may fail
if the sequence of bytes is corrupted or unexpected somehow. The examples above
show a case where there are not enough bytes.

It costs what running the decoder costs.

```geng
decodeWithReason : Decoder a -> Bytes -> Result { offset : Int, reason : String } a
```

Like [`decode`](#decode), but a failure says where and why.

    -- decodeWithReason (unsignedInt16 BE) <0007> == Ok 7
    -- decodeWithReason (unsignedInt32 BE) <0700> == Err { offset = 2, reason = "the input ended" }

The `offset` is a byte offset into the input. A [`failWith`](#failWith) gives
the offset it was reached at and its own reason. Running out of input gives the
input's length and `"the input ended"`: where the input ended, not where the
read that ran off it began. [`fail`](#fail) is `failWith "Bytes.Decode.fail"`,
[`string`](#string) on bytes that are not UTF-8 is `"not UTF-8"` at the
string's first byte, and [`bytes`](#bytes) of a negative length is
`"a negative length"`.

A decoder nested deep enough to exhaust JavaScript's stack gives offset `0` and
`"the stack was exhausted"`, because where it ran out is not known.

This and `failWith` are Geng's, and not in Gren's `gren-lang/core`.

It costs what running the decoder costs.

## Integers

```geng
signedInt8 : Decoder Int8
```

Decode one byte into an `Int8`.

The 8- and 16-bit decoders answer the type of their width rather than an `Int`,
so that a format read and written by one module uses one type: the encoders
take these types, and an `Int` they cannot write is an `Int` these cannot
answer. A byte that is a count, such as a length prefix, is
`UInt8.toInt` away:

    unsignedInt8 |> map UInt8.toInt |> andThen bytes

It costs O(1).

```geng
signedInt16 : Endianness -> Decoder Int16
```

Decode two bytes into an `Int16`.

It costs O(1).

```geng
signedInt32 : Endianness -> Decoder Int
```

Decode four bytes into an integer from `-2147483648` to `2147483647`.

It costs O(1).

```geng
unsignedInt8 : Decoder UInt8
```

Decode one byte into a `UInt8`.

It costs O(1).

```geng
unsignedInt16 : Endianness -> Decoder UInt16
```

Decode two bytes into a `UInt16`.

It costs O(1).

```geng
unsignedInt32 : Endianness -> Decoder UInt32
```

Decode four bytes into a `UInt32`.

A `UInt32` rather than an `Int`, because an `Int` is 32 bits and signed:
until 2026-09-13 this answered an `Int` holding `4294967295`, which printed as
that, compared unequal to `-1`, and became `-1` the moment it was added to
anything.

It costs O(1).

## Floats

```geng
float32 : Endianness -> Decoder Float
```

Decode four bytes into a floating point number.

It costs O(1).

```geng
float64 : Endianness -> Decoder Float
```

Decode eight bytes into a floating point number.

It costs O(1).

## Bytes

```geng
bytes : Int -> Decoder Bytes
```

Read a given number of bytes as a `Bytes` sequence. It is a view of the
input rather than a copy, so it costs the same at any length, and it holds
only the bytes it read: a decoder run on it cannot see past them.

It costs O(1), a view that keeps all of the input alive.

## Strings

```geng
string : Int -> Decoder String
```

Decode a given number of UTF-8 bytes into a `String`.

Most protocols store the length of the string right before the content, so you
will probably write things like this:

    import Bytes exposing (Endianness(..))
    import Bytes.Decode as Decode

    sizedString : Decode.Decoder String
    sizedString =
      Decode.unsignedInt32 BE
        |> Decode.andThen Decode.string

In this case we read the length as a 32-bit unsigned integer, but you have the
leeway to read the length as a [Base 128 Varint][pb] for ProtoBuf, a
[Variable-Length Integer][sql] for SQLite, or whatever else they dream up.

[pb]: https://developers.google.com/protocol-buffers/docs/encoding#varints
[sql]: https://www.sqlite.org/src4/doc/trunk/www/varint.wiki

It costs O(n) for n bytes, checking that they are UTF-8, and on JavaScript
decoding them as well.

## Map

```geng
map : (a -> b) -> Decoder a -> Decoder b
```

Transform the value produced by a decoder. If you encode negative numbers
in a special way, you can say something like this:

    negativeInt8 : Decoder Int
    negativeInt8 =
      map negate unsignedInt8

In practice you may see something like ProtoBuf’s [ZigZag encoding][zz] which
decreases the size of small negative numbers.

[zz]: https://developers.google.com/protocol-buffers/docs/encoding#types

It costs O(1) beyond the decoder it runs.

- ownership: keeps `func` after it returns
- ownership: may call `func` more than once

```geng
map2 : (a -> b -> result) -> Decoder a -> Decoder b -> Decoder result
```

Combine two decoders.

    import Bytes exposing ( Endianness(..) )
    import Bytes.Decode as Decode

    type alias Point =
        { x : Float
        , y : Float
        }

    makePoint : Float -> Float -> Point
    makePoint x y =
        { x = x
        , y = y
        }

    decoder : Decode.Decoder Point
    decoder =
        Decode.map2 makePoint (Decode.float32 BE) (Decode.float32 BE)

It costs O(1) beyond the decoders it runs.

- ownership: keeps `func` after it returns
- ownership: may call `func` more than once

```geng
map3 : (a -> b -> c -> result) -> Decoder a -> Decoder b -> Decoder c -> Decoder result
```

Combine three decoders.

It costs O(1) beyond the decoders it runs.

- ownership: keeps `func` after it returns
- ownership: may call `func` more than once

```geng
map4 : (a -> b -> c -> d -> result) -> Decoder a -> Decoder b -> Decoder c -> Decoder d -> Decoder result
```

Combine four decoders.

It costs O(1) beyond the decoders it runs.

- ownership: keeps `func` after it returns
- ownership: may call `func` more than once

```geng
map5 : (a -> b -> c -> d -> e -> result) -> Decoder a -> Decoder b -> Decoder c -> Decoder d -> Decoder e -> Decoder result
```

Combine five decoders. If you need to combine more things, it is possible
to define more of these with `map2` or `andThen`.

It costs O(1) beyond the decoders it runs.

- ownership: keeps `func` after it returns
- ownership: may call `func` more than once

## And Then

```geng
andThen : (a -> Decoder b) -> Decoder a -> Decoder b
```

Decode something **and then** use that information to decode something
else. This is most common with strings or sequences where you need to read
how long the value is going to be:

    import Bytes exposing (Endianness(..))
    import Bytes.Decode as Decode

    string : Decoder String
    string =
      Decode.unsignedInt32 BE
        |> Decode.andThen Decode.string

Check out the docs for [`succeed`](#succeed), [`fail`](#fail), and
[`loop`](#loop) to see `andThen` used in more ways!

It costs O(1) beyond the two decoders it runs and the callback.

- ownership: keeps `callback` after it returns
- ownership: may call `callback` more than once

```geng
succeed : a -> Decoder a
```

A decoder that always succeeds with a certain value. Maybe we are making
a `Maybe` decoder:

    import Bytes.Decode as Decode exposing (Decoder)

    maybe : Decoder a -> Decoder (Maybe a)
    maybe decoder =
      let
        helper n =
          if n == 0 then
            Decode.succeed Nothing
          else
            Decode.map Just decoder
      in
      Decode.unsignedInt8
        |> Decode.andThen helper

If the first byte is `00000000` then it is `Nothing`, otherwise we start
decoding the value and put it in a `Just`.

It costs O(1).

- ownership: takes `a`
- ownership: may keep a value of type a twice

```geng
fail : Decoder a
```

A decoder that always fails. This can be useful when using `andThen` to
decode custom types:

    import Bytes exposing (Endianness(..))
    import Bytes.Encode as Encode
    import Bytes.Decode as Decode

    type Distance = Yards Float | Meters Float

    toEncoder : Distance -> Encode.Encoder
    toEncoder distance =
      when distance is
        Yards n -> Encode.sequence [ Encode.unsignedInt8 0, Encode.float32 BE n ]
        Meters n -> Encode.sequence [ Encode.unsignedInt8 1, Encode.float32 BE n ]

    decoder : Decode.Decoder Distance
    decoder =
      Decode.unsignedInt8
        |> Decode.andThen pickDecoder

    pickDecoder : Int -> Decode.Decoder Distance
    pickDecoder tag =
      when tag is
        0 -> Decode.map Yards (Decode.float32 BE)
        1 -> Decode.map Meters (Decode.float32 BE)
        _ -> Decode.fail

The encoding chosen here uses an 8-bit unsigned integer to indicate which
variant we are working with. If we are working with yards do this, if we are
working with meters do that, and otherwise something went wrong!

It costs O(1).

```geng
failWith : String -> Decoder a
```

A decoder that always fails, with a reason.
[`decodeWithReason`](#decodeWithReason) gives the reason back with the offset
the decoder had reached, and [`decode`](#decode) gives `Nothing`, as it does for
`fail`.

    pickDecoder : Int -> Decode.Decoder Distance
    pickDecoder tag =
      when tag is
        0 -> Decode.map Yards (Decode.float32 BE)
        1 -> Decode.map Meters (Decode.float32 BE)
        _ -> Decode.failWith ("no distance has tag " ++ String.fromInt tag)

The offset is where the decoder is when it fails, so here it is just after the
tag byte.

It costs O(1).

## Loop

```geng
type Step state a
    = Loop state
    | Done a
```

Decide what steps to take next in your [`loop`](#loop).

If you are `Done`, you give the result of the whole `loop`. If you decide to
`Loop` around again, you give a new state to work from. Maybe you need to add
an item to an array? Or maybe you need to track some information about what you
just saw?

**Note:** It may be helpful to learn about [finite-state machines][fsm] to get
a broader intuition about using `state`. I.e. You may want to create a `type`
that describes four possible states, and then use `Loop` to transition between
them as you consume characters.

[fsm]: https://en.wikipedia.org/wiki/Finite-state_machine

- implicit instances: (Eq a, Eq state) => Eq (Step state a), (Ord a, Ord state) => Ord (Step state a), (Inspect a, Inspect state) => Inspect (Step state a)

```geng
loop : state -> (state -> Decoder (Step state a)) -> Decoder a
```

A decoder that can loop indefinitely. This can be helpful when parsing
repeated structures, like an array:

    import Bytes exposing (Endianness(..))
    import Bytes.Decode as Decode exposing (..)
    import UInt32

    array : Decoder a -> Decoder (Array a)
    array decoder =
      unsignedInt32 BE
        |> andThen (\len -> loop { left = UInt32.toInt len, items = [] } (arrayStep decoder))

    arrayStep : Decoder a -> { left : Int, items : Array a } -> Decoder (Step { left : Int, items : Array a } (Array a))
    arrayStep decoder state =
      if state.left <= 0 then
        succeed (Done state.items)
      else
        map (\x -> Loop { left = state.left - 1, items = Array.pushLast x state.items }) decoder

The `array` decoder first reads a 32-bit unsigned integer. That determines how
many items will be decoded. From there we use [`loop`](#loop) to track all the
items we have parsed so far and figure out when to stop.

It costs O(1) a step beyond the decoders its steps run, and to collect items it
should push them onto its state with [`Array.pushLast`](Array#pushLast), which
is linear on every target when it pushes onto what the step before answered.

- ownership: takes `state`
- ownership: keeps `callback` after it returns
- ownership: may call `callback` more than once
- ownership: may keep a value of type state twice
