## Int64  (core 7.4.2)

Builds for every target.

The bounds and the conversions of a 64-bit signed integer.

The **type** is [Basics.Int64](Basics#Int64) rather than this module's, because
`Basics` is imported into every module without being asked and a width that had
to be imported before it could be written in a type annotation would be a width
nobody used. So this module is the arithmetic's companion and not its home:
`+`, `//`, `modBy` and `Bitwise.shiftLeftBy` all work on an `Int64` with no
import at all, and what is here is what only this width can answer.

**When to use one.** An index into something in memory is an `Int`; the size,
offset or position of something outside the process is an `Int64`. A file's
byte size, a database row id and a timestamp in milliseconds are `Int64`; an
`Array` index is not.


## Bounds

## Costs

An `Int64` is a JavaScript `BigInt`, wrapped with `BigInt.asIntN` after each
operation that can leave the range, so every operation on one there, the
conversions here and the arithmetic in `Basics` alike, is a `BigInt` operation:
about 2.2 times a float's on timestamp-shaped code and 20 to 30 times an
`Int`'s in arithmetic-heavy loops. Natively it is an
`int64_t`, and on the BEAM an Erlang integer wrapped to 64 bits after each
operation, which is a bignum on the heap beyond 2^59 in magnitude. Every
function here is O(1). Costs are per call.

```geng
minValue : Int64
```

`-9223372036854775808`.

Written as its digits: a literal directly under a `-` is folded before it is
range-checked, so this is one value with no arithmetic anywhere near it.

It costs O(1): it is a constant.

```geng
maxValue : Int64
```

`9223372036854775807`.

It costs O(1): it is a constant.

## Conversions

The rule is that **arithmetic wraps and conversions saturate**. Widening from
`Int` is exact and has one name; narrowing to `Int` has three, and they are the
three different things a caller can mean:

  - [toInt](#toInt) saturates -- an `Int64` above `2147483647` becomes
    `2147483647`. This is the one to reach for when the number is a quantity.
  - [toIntWrap](#toIntWrap) keeps the low 32 bits. This is the one to reach for
    when the number is a bit pattern -- a hash, a protobuf field, a checksum.
  - [toIntChecked](#toIntChecked) answers `Nothing` rather than either.

There is deliberately no wrapping *conversion* that silently turns a large
positive into a negative: a caller who wants the low bits says so.

```geng
fromInt : Int -> Int64
```

Widen an `Int`. Exact, total, and the conversion that every `Int64` in a
migrated API is reached through.

    Int64.fromInt 42 == Int64.fromInt 42

It costs O(1).

```geng
toInt : Int64 -> Int
```

Narrow to an `Int`, **saturating** at `Int`'s bounds.

    Int64.toInt (Int64.fromInt 42) == 42

    Int64.toInt Int64.maxValue == 2147483647

    Int64.toInt Int64.minValue == -2147483648

It costs O(1): two comparisons and a narrowing.

```geng
toIntWrap : Int64 -> Int
```

Narrow to an `Int` by keeping the **low 32 bits**.

    Int64.toIntWrap (Int64.fromInt 42) == 42

    Int64.toIntWrap Int64.maxValue == -1

It costs O(1).

```geng
toIntChecked : Int64 -> Maybe Int
```

Narrow to an `Int`, or `Nothing` when it does not fit.

    Int64.toIntChecked (Int64.fromInt 42) == Just 42

    Int64.toIntChecked Int64.maxValue == Nothing

It costs O(1): two comparisons and a narrowing.

## From another width

There is a conversion for every ordered pair of numeric types, and each one is
in the module of the type it **produces** -- except where that
type is `Int` or `Float`, which have no module and are reached by the `to*`
names above. So this section is every width an `Int64` can be made from, and
`UInt32.fromInt64` and `UInt64.fromInt64` are where an `Int64` goes.

```geng
fromUInt32 : UInt32 -> Int64
```

Widen a `UInt32`. Exact and total: 32 unsigned bits fit inside 63 signed
ones with a bit to spare, so this conversion has one name the way
[fromInt](#fromInt) does.

    Int64.fromUInt32 UInt32.maxValue == 4294967295

It costs O(1).

```geng
fromUInt64 : UInt64 -> Int64
```

Reinterpret a `UInt64`, **saturating** at [maxValue](#maxValue).

The two types are the same 64 bits and neither is a subset of the other: the
top half of a `UInt64` has no signed reading, and a negative `Int64` has no
unsigned one. So this is the narrowing shape and it carries three names.

    Int64.fromUInt64 (UInt64.fromInt 42) == 42

    Int64.fromUInt64 UInt64.maxValue == Int64.maxValue

It costs O(1): a comparison and a reinterpretation.

```geng
fromUInt64Wrap : UInt64 -> Int64
```

Reinterpret a `UInt64`'s 64 bits as signed. No bit moves.

    Int64.fromUInt64Wrap UInt64.maxValue == -1

It costs O(1).

```geng
fromUInt64Checked : UInt64 -> Maybe Int64
```

Reinterpret a `UInt64`, or `Nothing` when it is above
[maxValue](#maxValue).

    Int64.fromUInt64Checked UInt64.maxValue == Nothing

It costs O(1): a comparison and a reinterpretation.

## To a float

```geng
toFloat : Int64 -> Float
```

Convert to a `Float`.

Total, and lossy above `2^53` -- an `Int64` has 63 bits of magnitude and a
`Float` has 53, so a large one rounds to nearest, ties to even. This is the one
lossy-but-total conversion with no `*Wrap` sibling: there is no
finite answer it could saturate at, because it always has one.

    Int64.toFloat (Int64.fromInt 42) == 42.0

It costs O(1).

## From a float

The float-to-integer family, at this width. Each **saturates** -- a value
above [maxValue](#maxValue) becomes it, one below [minValue](#minValue) becomes
that, and a `NaN` becomes `0` -- and each is defined from `Float` only, because
a `Float32` widens first.

The four names are the four roundings and not four narrowings, which is why
they are not called `fromFloat`: a `Float` does not fit in an `Int64` in the way
a `UInt32` does, and the caller has to say which integer near the value they
mean. [Math](Math)'s `round`, `floor`, `ceiling` and `truncate` are these same
four at `Int`.

```geng
round : Float -> Int64
```

Round to the nearest `Int64`, **saturating** at this type's bounds. A tie
goes towards positive infinity.

    Int64.round 1.5 == Int64.fromInt 2

    Int64.round -1.5 == Int64.fromInt -1

    Int64.round 1.0e30 == Int64.maxValue

    Int64.round (0 / 0) == Int64.fromInt 0

It costs O(1): a floor, a comparison and a saturating conversion.

```geng
floor : Float -> Int64
```

Round down to an `Int64`, **saturating** at this type's bounds.

    Int64.floor -1.5 == Int64.fromInt -2

It costs O(1): a floor and a saturating conversion.

```geng
ceiling : Float -> Int64
```

Round up to an `Int64`, **saturating** at this type's bounds.

    Int64.ceiling 1.5 == Int64.fromInt 2

It costs O(1): a ceiling and a saturating conversion.

```geng
truncate : Float -> Int64
```

Round towards zero to an `Int64`, **saturating** at this type's bounds.

    Int64.truncate -1.5 == Int64.fromInt -1

It costs O(1): a truncation and a saturating conversion.
