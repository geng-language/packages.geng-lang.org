## Int16  (core 0.1.0)

Builds for every target.

The bounds and the conversions of a 16-bit signed integer.

The **type** is [Basics.Int16](Basics#Int16), so `+`, `//`, `modBy` and
`Bitwise.shiftLeftBy` all work on one with no import, and wrap at its width. A literal is given the type by an annotation:
`(32767 : Int16)`.

**When to use one.** For a signed 16-bit field of a binary format, or a C `int16_t` or a Java `short` across an extern. It is not smaller in memory than an `Int`
anywhere but inside a `Bytes`, and it is not faster: every operation is `Int`'s
and a wrap.

**It converts through `Int` and nothing else.** An `Int64` becomes one
through [Int64.toInt](Int64#toInt) first, and a `Float` through
[Math.round](Math#round) or its siblings.


## Bounds

```geng
minValue : Int16
```

`-32768`.

It costs O(1): it is a constant.

```geng
maxValue : Int16
```

`32767`.

It costs O(1): it is a constant.

## To an `Int`

Every `Int16` is an `Int`, so this has one name and no variants.

```geng
toInt : Int16 -> Int
```

Widen to an `Int`. Exact.

    Int16.toInt Int16.maxValue == 32767

It costs O(1).

## From an `Int`

Three names: saturating, the low bits, and `Maybe`.

```geng
fromInt : Int -> Int16
```

Narrow an `Int`, **saturating** at both of this type's bounds.

    Int16.fromInt 42 == (42 : Int16)

    Int16.fromInt -32769 == Int16.minValue

    Int16.fromInt 100000 == Int16.maxValue

It costs O(1): two comparisons and a narrowing.

```geng
fromIntWrap : Int -> Int16
```

Narrow an `Int` by keeping its **low 16 bits**, read as signed.

    Int16.fromIntWrap 32768 == Int16.minValue

It costs O(1).

```geng
fromIntChecked : Int -> Maybe Int16
```

Narrow an `Int`, or `Nothing` when it does not fit.

    Int16.fromIntChecked 42 == Just (42 : Int16)

    Int16.fromIntChecked 32768 == Nothing

It costs O(1): two comparisons and a narrowing.

## To a float

```geng
toFloat : Int16 -> Float
```

Convert to a `Float`. Exact.

    Int16.toFloat Int16.maxValue == 32767.0

It costs O(1).
