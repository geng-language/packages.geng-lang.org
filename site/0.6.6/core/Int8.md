## Int8  (core 7.4.2)

Builds for every target.

The bounds and the conversions of an 8-bit signed integer.

The **type** is [Basics.Int8](Basics#Int8), so `+`, `//`, `modBy` and
`Bitwise.shiftLeftBy` all work on one with no import, and wrap at its width. A
literal is given the type by an annotation: `(127 : Int8)`.

**When to use one.** For a signed byte in a binary format, or a C `int8_t` or a Java `byte` across an extern. It is not smaller in memory than an `Int`
anywhere but inside a `Bytes`, and it is not faster: every operation is `Int`'s
and a wrap.

**It converts through `Int` and nothing else**. An `Int64` becomes one
through [Int64.toInt](Int64#toInt) first, and a `Float` through
[Math.round](Math#round) or its siblings.


## Bounds

```geng
minValue : Int8
```

`-128`.

It costs O(1): it is a constant.

```geng
maxValue : Int8
```

`127`.

It costs O(1): it is a constant.

## To an `Int`

Every `Int8` is an `Int`, so this has one name and no variants.

```geng
toInt : Int8 -> Int
```

Widen to an `Int`. Exact.

    Int8.toInt Int8.maxValue == 127

It costs O(1).

## From an `Int`

The three names every narrowing has: saturating, the low bits, and `Maybe`.

```geng
fromInt : Int -> Int8
```

Narrow an `Int`, **saturating** at both of this type's bounds.

    Int8.fromInt 42 == (42 : Int8)

    Int8.fromInt -129 == Int8.minValue

    Int8.fromInt 100000 == Int8.maxValue

It costs O(1): two comparisons and a narrowing.

```geng
fromIntWrap : Int -> Int8
```

Narrow an `Int` by keeping its **low 8 bits**, read as signed.

    Int8.fromIntWrap 128 == Int8.minValue

It costs O(1).

```geng
fromIntChecked : Int -> Maybe Int8
```

Narrow an `Int`, or `Nothing` when it does not fit.

    Int8.fromIntChecked 42 == Just (42 : Int8)

    Int8.fromIntChecked 128 == Nothing

It costs O(1): two comparisons and a narrowing.

## To a float

```geng
toFloat : Int8 -> Float
```

Convert to a `Float`. Exact.

    Int8.toFloat Int8.maxValue == 127.0

It costs O(1).
