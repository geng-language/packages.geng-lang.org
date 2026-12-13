## UInt64  (core 7.4.2)

Builds for every target.

The bounds and the conversions of a 64-bit unsigned integer.

The **type** is [Basics.UInt64](Basics#UInt64), for the reason
[Int64](Int64) gives.

**When to use one.** [UInt32](UInt32)'s reasons at twice the width, and
[Int64](Int64)'s cost: a `UInt64` is a JavaScript `BigInt`, so it is the type
for a 64-bit bit pattern and not for a loop counter.


## Bounds

## Costs

A `UInt64` is a JavaScript `BigInt`, wrapped with `BigInt.asUintN` after each
operation that can leave the range, so every operation on one there is a
`BigInt` operation, at `Int64`'s cost: about 2.2 times a float's on
timestamp-shaped code and 20 to 30 times an `Int`'s in arithmetic-heavy loops.
Natively it is a `uint64_t`, and on the BEAM an Erlang integer masked to 64
bits after each operation, which is a bignum on the heap from 2^59 up. Every
function here is O(1). Costs are per call.

```geng
minValue : UInt64
```

`0`.

It costs O(1): it is a constant.

```geng
maxValue : UInt64
```

`18446744073709551615`.

It costs
 O(1): it is a constant.

## From an `Int`

```geng
fromInt : Int -> UInt64
```

Widen an `Int`, **saturating** at `0`.

    UInt64.fromInt -1 == UInt64.minValue

It costs O(1).

```geng
fromIntWrap : Int -> UInt64
```

Widen an `Int` and reinterpret its 64 sign-extended bits as unsigned.

    UInt64.fromIntWrap -1 == UInt64.maxValue

It costs O(1).

```geng
fromIntChecked : Int -> Maybe UInt64
```

Widen an `Int`, or `Nothing` when it is negative.

It costs O(1).

## To an `Int`

```geng
toInt : UInt64 -> Int
```

Narrow to an `Int`, **saturating** at `2147483647`.

    UInt64.toInt UInt64.maxValue == 2147483647

It costs O(1).

```geng
toIntWrap : UInt64 -> Int
```

Narrow to an `Int` by keeping the **low 32 bits**.

    UInt64.toIntWrap UInt64.maxValue == -1

It costs O(1).

```geng
toIntChecked : UInt64 -> Maybe Int
```

Narrow to an `Int`, or `Nothing` when it does not fit.

It costs O(1).

## From another width

A conversion lives in the module of the type it **produces**, so this is
every width a `UInt64` can be made from; a `UInt64` leaves through
[UInt32.fromUInt64](UInt32#fromUInt64) and
[Int64.fromUInt64](Int64#fromUInt64), both of which narrow and so carry the
three names.

```geng
fromUInt32 : UInt32 -> UInt64
```

Widen a `UInt32`. Exact and total: every `UInt32` is a `UInt64`.

    UInt64.fromUInt32 UInt32.maxValue == 4294967295

It costs O(1).

```geng
fromInt64 : Int64 -> UInt64
```

Reinterpret an `Int64`, **saturating** at [minValue](#minValue). The two
types are the same 64 bits, and the only `Int64` a `UInt64` cannot hold is a
negative one.

    UInt64.fromInt64 (Int64.fromInt 42) == 42

    UInt64.fromInt64 Int64.minValue == UInt64.minValue

It costs O(1).

```geng
fromInt64Wrap : Int64 -> UInt64
```

Reinterpret an `Int64`'s 64 bits as unsigned. No bit moves.

    UInt64.fromInt64Wrap (Int64.fromInt -1) == UInt64.maxValue

It costs O(1).

```geng
fromInt64Checked : Int64 -> Maybe UInt64
```

Reinterpret an `Int64`, or `Nothing` when it is negative.

    UInt64.fromInt64Checked Int64.minValue == Nothing

It costs O(1).

## To a float

```geng
toFloat : UInt64 -> Float
```

Convert to a `Float`.

Total, and lossy above `2^53`: a `UInt64` has 64 bits of magnitude and a
`Float` has 53, so a large one rounds to nearest, ties to even.

It costs O(1).

## From a float

The float-to-integer family, at this width: each **saturates** at
[minValue](#minValue) and [maxValue](#maxValue), a `NaN` is `0`, and each takes
a `Float` only, a `Float32` widening first. [Math](Math)'s four of these names
are the same operations at `Int`.

This is the one width whose range a `Float` cannot cover. Above `2^53` the
doubles are further apart than the integers -- by `2^63` they are 2048 apart --
so most `UInt64`s are not the conversion of any `Float` at all, and an argument
that came from arithmetic has already rounded before it gets here. The
conversion itself is exact at every `Float` it is given.

```geng
round : Float -> UInt64
```

Round to the nearest `UInt64`, **saturating** at this type's bounds. A tie
goes towards positive infinity.

    UInt64.round 1.5 == UInt64.fromInt 2

    UInt64.round -1.5 == UInt64.minValue

    UInt64.round (0 / 0) == UInt64.minValue

It costs O(1): a floor, comparisons and a saturating conversion.

```geng
floor : Float -> UInt64
```

Round down to a `UInt64`, **saturating** at this type's bounds.

    UInt64.floor 1.5 == UInt64.fromInt 1

It costs O(1): a floor and a saturating conversion.

```geng
ceiling : Float -> UInt64
```

Round up to a `UInt64`, **saturating** at this type's bounds.

    UInt64.ceiling 1.5 == UInt64.fromInt 2

It costs O(1): a ceiling and a saturating conversion.

```geng
truncate : Float -> UInt64
```

Round towards zero to a `UInt64`, **saturating** at this type's bounds.

    UInt64.truncate -0.5 == UInt64.minValue

It costs O(1): a truncation and a saturating conversion.
