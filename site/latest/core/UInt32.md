## UInt32  (core 7.4.2)

Builds for every target.

The bounds and the conversions of a 32-bit unsigned integer.

The **type** is [Basics.UInt32](Basics#UInt32), for the reason
[Int64](Int64) gives: `+`, `//`, `modBy` and `Bitwise.shiftLeftBy` all work on
a `UInt32` with no import at all.

**When to use one.** For a value that is a bit pattern rather than a quantity:
a hash, a PCG generator's state, a protobuf `fixed32`, four colour channels
packed into a word. Arithmetic wraps at `2^32` the way an `Int`'s wraps at
`2^31`, both right shifts are the logical one, and `//` and `divFloor` are the
same division because there is no sign for them to disagree about.


## Bounds

## Costs

A `UInt32` is a JavaScript number kept in `[0, 2^32)` by `>>> 0` after each
operation, a `uint32_t` natively, and an Erlang integer masked to 32 bits on
the BEAM, so each operation on one costs about what an `Int`'s does, and none
is a `BigInt`. Every function here is O(1). Costs are per call.

```geng
minValue : UInt32
```

`0`.

It costs O(1): it is a constant.

```geng
maxValue : UInt32
```

`4294967295`.

It costs O(1): it is a constant.

## From an `Int`

An `Int` is signed and a `UInt32` is not, so the only `Int` a `UInt32` cannot
hold is a negative one -- and the three names are the three things to do with
it.

```geng
fromInt : Int -> UInt32
```

Widen an `Int`, **saturating** at `0`.

    UInt32.fromInt 42 == UInt32.fromInt 42

    UInt32.fromInt -1 == UInt32.minValue

It costs O(1).

```geng
fromIntWrap : Int -> UInt32
```

Reinterpret an `Int`'s 32 bits as unsigned.

    UInt32.fromIntWrap -1 == UInt32.maxValue

It costs O(1).

```geng
fromIntChecked : Int -> Maybe UInt32
```

Widen an `Int`, or `Nothing` when it is negative.

    UInt32.fromIntChecked 42 == Just (UInt32.fromInt 42)

    UInt32.fromIntChecked -1 == Nothing

It costs O(1).

## To an `Int`

An `Int` holds 31 bits of magnitude and a `UInt32` holds 32, so the only
`UInt32` an `Int` cannot hold is one above `2147483647`.

**`shiftRightZfBy 0` is not this conversion**, though in Gren, which has no
such type, it is the thing people reach for. It produces a value typed `Int`
that no 32-bit signed integer can hold. [toIntWrap](#toIntWrap) is what it was
standing in for, read in the other direction.

```geng
toInt : UInt32 -> Int
```

Narrow to an `Int`, **saturating** at `2147483647`.

    UInt32.toInt (UInt32.fromInt 42) == 42

    UInt32.toInt UInt32.maxValue == 2147483647

It costs O(1).

```geng
toIntWrap : UInt32 -> Int
```

Reinterpret a `UInt32`'s 32 bits as signed.

    UInt32.toIntWrap UInt32.maxValue == -1

It costs O(1).

```geng
toIntChecked : UInt32 -> Maybe Int
```

Narrow to an `Int`, or `Nothing` when it does not fit.

    UInt32.toIntChecked (UInt32.fromInt 42) == Just 42

    UInt32.toIntChecked UInt32.maxValue == Nothing

It costs O(1).

## From another width

A conversion is in the module of the type it **produces**, so this is
every width a `UInt32` can be made from; a `UInt32` goes to another width
through [Int64.fromUInt32](Int64#fromUInt32) and
[UInt64.fromUInt32](UInt64#fromUInt32), which are both exact and have one name
each.

```geng
fromInt64 : Int64 -> UInt32
```

Narrow an `Int64`, **saturating** at both of this type's bounds. An `Int64`
below `0` becomes [minValue](#minValue) and one above `4294967295` becomes
[maxValue](#maxValue).

    UInt32.fromInt64 (Int64.fromInt 42) == UInt32.fromInt 42

    UInt32.fromInt64 Int64.minValue == UInt32.minValue

    UInt32.fromInt64 Int64.maxValue == UInt32.maxValue

It costs O(1), and on JavaScript it reads a `BigInt`.

```geng
fromInt64Wrap : Int64 -> UInt32
```

Narrow an `Int64` by keeping its **low 32 bits**.

Composed rather than primitive, and the composition is the whole of what it
means: drop to 32 bits, then read those bits as unsigned.

    UInt32.fromInt64Wrap (Int64.fromInt -1) == UInt32.maxValue

It costs O(1), and on JavaScript it reads a `BigInt`.

```geng
fromInt64Checked : Int64 -> Maybe UInt32
```

Narrow an `Int64`, or `Nothing` when it does not fit.

    UInt32.fromInt64Checked Int64.maxValue == Nothing

It costs O(1), and on JavaScript it reads a `BigInt`.

```geng
fromUInt64 : UInt64 -> UInt32
```

Narrow a `UInt64`, **saturating** at [maxValue](#maxValue). Both types are
unsigned, so there is no lower bound to saturate at.

    UInt32.fromUInt64 UInt64.maxValue == UInt32.maxValue

It costs O(1), and on JavaScript it reads a `BigInt`.

```geng
fromUInt64Wrap : UInt64 -> UInt32
```

Narrow a `UInt64` by keeping its **low 32 bits**.

    UInt32.fromUInt64Wrap UInt64.maxValue == UInt32.maxValue

It costs O(1), and on JavaScript it reads a `BigInt`.

```geng
fromUInt64Checked : UInt64 -> Maybe UInt32
```

Narrow a `UInt64`, or `Nothing` when it is above [maxValue](#maxValue).

It costs O(1), and on JavaScript it reads a `BigInt`.

## To a float

```geng
toFloat : UInt32 -> Float
```

Convert to a `Float`. Exact: 32 bits of magnitude fit in a `Float`'s 53
with room to spare.

    UInt32.toFloat UInt32.maxValue == 4294967295.0

It costs O(1).

## From a float

The float-to-integer family, at this width: each **saturates** at
[minValue](#minValue) and [maxValue](#maxValue), a `NaN` is `0`, and each takes
a `Float` only, a `Float32` widening first. [Math](Math)'s four of these names
are the same operations at `Int`.

```geng
round : Float -> UInt32
```

Round to the nearest `UInt32`, **saturating** at this type's bounds. A tie
goes towards positive infinity.

    UInt32.round 1.5 == UInt32.fromInt 2

    UInt32.round -1.5 == UInt32.minValue

    UInt32.round 1.0e30 == UInt32.maxValue

It costs O(1): a floor, comparisons and a saturating conversion.

```geng
floor : Float -> UInt32
```

Round down to a `UInt32`, **saturating** at this type's bounds.

    UInt32.floor 1.5 == UInt32.fromInt 1

It costs O(1): a floor and a saturating conversion.

```geng
ceiling : Float -> UInt32
```

Round up to a `UInt32`, **saturating** at this type's bounds.

    UInt32.ceiling 1.5 == UInt32.fromInt 2

It costs O(1): a ceiling and a saturating conversion.

```geng
truncate : Float -> UInt32
```

Round towards zero to a `UInt32`, **saturating** at this type's bounds.

    UInt32.truncate -0.5 == UInt32.minValue

It costs O(1): a truncation and a saturating conversion.
