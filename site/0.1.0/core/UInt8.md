## UInt8  (core 0.1.0)

Builds for every target.

The bounds and the conversions of an 8-bit unsigned integer, a byte.

The **type** is [Basics.UInt8](Basics#UInt8), so `+`, `//`, `modBy` and
`Bitwise.shiftLeftBy` all work on one with no import, and wrap at its width. A
literal is given the type by an annotation: `(255 : UInt8)`.

**When to use one.** For one byte of a binary format, or a C `uint8_t` across an extern. It is not smaller in memory than an `Int`
anywhere but inside a `Bytes`, and it is not faster: every operation is `Int`'s
and a wrap.

**It converts through `Int` and nothing else**. An `Int64` becomes one
through [Int64.toInt](Int64#toInt) first, and a `Float` through
[Math.round](Math#round) or its siblings.


## Bounds

```geng
minValue : UInt8
```

`0`.

It costs O(1): it is a constant.

```geng
maxValue : UInt8
```

`255`.

It costs O(1): it is a constant.

## To an `Int`

Every `UInt8` is an `Int`, so this has one name and no variants.

```geng
toInt : UInt8 -> Int
```

Widen to an `Int`. Exact.

    UInt8.toInt UInt8.maxValue == 255

It costs O(1).

## From an `Int`

The three names every narrowing has: saturating, the low bits, and `Maybe`.

```geng
fromInt : Int -> UInt8
```

Narrow an `Int`, **saturating** at both of this type's bounds.

    UInt8.fromInt 42 == (42 : UInt8)

    UInt8.fromInt -1 == UInt8.minValue

    UInt8.fromInt 100000 == UInt8.maxValue

It costs O(1): two comparisons and a narrowing.

```geng
fromIntWrap : Int -> UInt8
```

Narrow an `Int` by keeping its **low 8 bits**.

    UInt8.fromIntWrap -1 == UInt8.maxValue

It costs O(1).

```geng
fromIntChecked : Int -> Maybe UInt8
```

Narrow an `Int`, or `Nothing` when it does not fit.

    UInt8.fromIntChecked 42 == Just (42 : UInt8)

    UInt8.fromIntChecked 256 == Nothing

It costs O(1): two comparisons and a narrowing.

## To a float

```geng
toFloat : UInt8 -> Float
```

Convert to a `Float`. Exact.

    UInt8.toFloat UInt8.maxValue == 255.0

It costs O(1).
