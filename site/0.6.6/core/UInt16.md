## UInt16  (core 7.4.2)

Builds for every target.

The bounds and the conversions of a 16-bit unsigned integer.

The **type** is [Basics.UInt16](Basics#UInt16), so `+`, `//`, `modBy` and
`Bitwise.shiftLeftBy` all work on one with no import, and wrap at its width. A literal is given the type by an annotation:
`(65535 : UInt16)`.

**When to use one.** For an unsigned 16-bit field of a binary format -- a port, a length -- or a C `uint16_t` across an extern. It is not smaller in memory than an `Int`
anywhere but inside a `Bytes`, and it is not faster: every operation is `Int`'s
and a wrap.

**It converts through `Int` and nothing else.** An `Int64` becomes one
through [Int64.toInt](Int64#toInt) first, and a `Float` through
[Math.round](Math#round) or its siblings.


## Bounds

```geng
minValue : UInt16
```

`0`.

It costs O(1): it is a constant.

```geng
maxValue : UInt16
```

`65535`.

It costs O(1): it is a constant.

## To an `Int`

Every `UInt16` is an `Int`, so this has one name and no variants.

```geng
toInt : UInt16 -> Int
```

Widen to an `Int`. Exact.

    UInt16.toInt UInt16.maxValue == 65535

It costs O(1).

## From an `Int`

Three names: saturating, the low bits, and `Maybe`.

```geng
fromInt : Int -> UInt16
```

Narrow an `Int`, **saturating** at both of this type's bounds.

    UInt16.fromInt 42 == (42 : UInt16)

    UInt16.fromInt -1 == UInt16.minValue

    UInt16.fromInt 100000 == UInt16.maxValue

It costs O(1): two comparisons and a narrowing.

```geng
fromIntWrap : Int -> UInt16
```

Narrow an `Int` by keeping its **low 16 bits**.

    UInt16.fromIntWrap -1 == UInt16.maxValue

It costs O(1).

```geng
fromIntChecked : Int -> Maybe UInt16
```

Narrow an `Int`, or `Nothing` when it does not fit.

    UInt16.fromIntChecked 42 == Just (42 : UInt16)

    UInt16.fromIntChecked 65536 == Nothing

It costs O(1): two comparisons and a narrowing.

## To a float

```geng
toFloat : UInt16 -> Float
```

Convert to a `Float`. Exact.

    UInt16.toFloat UInt16.maxValue == 65535.0

It costs O(1).
