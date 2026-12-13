## Basics  (core 7.4.2)

Builds for every target.

Tons of useful functions that get imported by default.


## Numbers

## Costs

Costs are per call. An `Int` is a 32-bit integer on every target (a JavaScript
number, a C `int32_t`, an Erlang integer wrapped to 32 bits) and a `Float` an
IEEE double, so arithmetic on either is O(1), and on the BEAM a `Float`
operation is a guarded call, since a `Float` there may be an atom standing for
NaN or an infinity. `Int64` and `UInt64` are BigInts on JavaScript, about 2.2
times a float on timestamp-shaped code and 20 to 30 times an `Int` in
arithmetic-heavy loops, and a `Float32` is rounded after every operation, with
`Math.fround` on JavaScript. `==` and `compare` cost what the instance at the
type costs: O(1) at a number, `Char` or `Bool`, a walk to the first difference
at a `String` or an `Array`, and a derived instance compares components in
order and stops at the first that differs. `++` on
strings and arrays writes in place onto the latest version of an operand on
JavaScript and natively, so a loop that appends to an accumulator is linear
there.

- `(+)`: It costs O(1) at every numeric type.
- `(-)`: It costs O(1) at every numeric type.
- `(*)`: It costs O(1) at every numeric type.
- `(/)`: It costs O(1), and at `Float32` a rounding to single precision after
  the division.
- `(//)`: It costs O(1): a test of the divisor for zero and one division.
- `(^)`: It costs one multiplication or two for each bit of an integer
  exponent, at most the type's width, and at `Float` and `Float32` one run of
  fdlibm's `pow` written in Geng, a constant factor over the host's own.
- `negate`: It costs O(1) at every numeric type.
- `divFloor`: It costs O(1): a test of the divisor for zero, one division and
  one remainder.
- `remainderBy`: It costs O(1): a test of the divisor for zero and one
  remainder.
- `modBy`: It costs O(1): a test of the divisor for zero and one remainder.
- `isNaN`: It costs O(1).
- `isInfinite`: It costs O(1).
- `(==)`: It costs what the type's `eq` costs: O(1) at a number, a `Char` or a
  `Bool`, O(1) for two `String`s or `Array`s of different lengths and at most
  the length otherwise, and for a derived instance a comparison of the
  components in order that stops at the first that differs (`Dict`'s and
  `Set`'s say their own).
- `(/=)`: It costs what `==` costs at the type.
- `compare`: It costs what the type's `compare` costs: O(1) at a number or a
  `Char`, the common prefix of two `Array`s, and of two `String`s natively and
  on the BEAM, while on JavaScript two different strings are both scanned whole
  for a surrogate unless both are Latin-1; a derived instance orders by
  constructor first and then compares components until the first that is not
  `EQ`.
- `(<)`: It costs one `compare`.
- `(>)`: It costs one `compare`.
- `(<=)`: It costs one `compare`.
- `(>=)`: It costs one `compare`.
- `(&&)`: It costs O(1), and the operator does not evaluate its right operand
  when the left one is `False`.
- `(||)`: It costs O(1), and the operator does not evaluate its right operand
  when the left one is `True`.
- `(++)`: At `String` and `Array` it costs the operand added, amortized, when
  the other is the latest version grown at that end (on JavaScript a string
  append is V8's, which joins the two at once and copies when the result is
  next read), and O(n + m) otherwise, except that on the BEAM an `Array` append
  pushes the shorter operand onto the longer as a tree, O(k log₃₂ n) for k
  pushed, unless both are flat and longer than 32 and within a factor of four
  of each other, which copies both.
- `(<|)`: It costs one call.
- `(|>)`: It costs one call.
- `(<<)`: It costs O(1) to compose, and two calls each time the composition is
  called.
- `(>>)`: It costs O(1) to compose, and two calls each time the composition is
  called.

```geng
type Int
```

An `Int` is a whole number. Valid syntax for integers includes:

    0

    42

    9000

    0xFF -- 255 in hexadecimal

    0x0A --  10 in hexadecimal

**Note:** `Int` math is well-defined in the range `-2^31` to `2^31 - 1`. Outside
of that range, the behavior is determined by the compilation target. When
generating JavaScript, the safe range expands to `-(2^53 - 1)` to `2^53 - 1` for some
operations, but if we generate WebAssembly some day, we would do the traditional
[integer overflow][io]. This quirk is necessary to get good performance on
quirky compilation targets.

**Historical Note:** The name `Int` comes from the term [integer]. It appears
that the `int` abbreviation was introduced in [ALGOL 68][68], shortening it
from `integer` in [ALGOL 60][60]. Today, almost all programming languages use
this abbreviation.

[io]: https://en.wikipedia.org/wiki/Integer_overflow
[integer]: https://en.wikipedia.org/wiki/Integer
[60]: https://en.wikipedia.org/wiki/ALGOL_60
[68]: https://en.wikipedia.org/wiki/ALGOL_68

- instance: Eq Int (Equal when the two numbers are.)
- instance: Integral Int (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`.
`-2147483648 // -1` wraps back to `-2147483648`.)
- instance: Num Int (Arithmetic on 32-bit integers, which wraps on every target:
`2147483647 + 1 == -2147483648`. `pow` squares and multiplies, wrapping as it
goes, so `2 ^ 32 == 0`; a negative exponent gives `0`, except at the bases
`1` and `-1`.)
- instance: Ord Int (Numeric order.)

```geng
type alias Nat =
    Int
```

An `Int` that is never negative: a count, a size or an index.

    half : Nat -> Int
    half n =
        n // 2

The refinement checker asks every call of `half` to show its argument is at
least 0, and lets `half`'s body know it is. A name written on it is the
argument's, and a predicate written after it is asked too:
`(i : Nat where i < Array.length array)` is `0 <= i && i < Array.length array`.

- refinement: the value `n`: 0 <= n

```geng
class Num a where
    add : a -> a -> a
    fromInt : Int -> a
    mul : a -> a -> a
    negate : a -> a
    pow : a -> a -> a
    sub : a -> a -> a
```

The types arithmetic works on: `Int`, `Float` and the sized numeric types.

`Num` is a **closed** class: which types belong to it is fixed by the compiler
and only `core` may write an instance. Each member has its own body for each
method, since a sum at `Int` has to come back into range and a sum at `Float`
must not.

    3002 + 4004 == 7006 -- all ints

    3.14 + 3.14 == 6.28 -- all floats

You _cannot_ add an `Int` and a `Float` directly though. Use functions like
[toFloat](#toFloat) or [round](Math#round) to convert both values to the same type.
So if you needed to add a array length to a `Float` for some reason, you
could say one of these:

    3.14 + toFloat (Array.length [ 1, 2, 3 ]) == 6.14

    round 3.14 + Array.length [ 1, 2, 3 ] == 6

**Note:** Languages like Java and JavaScript automatically convert `Int` values
to `Float` values when you mix and match. This can make it difficult to be sure
exactly what type of number you are dealing with. When you try to _infer_ these
conversions (as Scala does) it can be even more confusing. Geng has opted for a
design that makes all conversions explicit.

`negate` is what unary `-` means, at either member. At `Int` it wraps like
everything else, so `negate x` and `0 - x` agree at every input including the
minimum.

`fromInt` is what an integer literal means where its type is a variable.
In `double : Num a => a -> a` saying `x + 1`, the `1` has no width of its own,
so the compiler writes it as `fromInt 1` taken out of the instance the caller
passed, and folds it back into a literal wherever specialization knows which
instance that is. It is not exposed: a literal is how a program says it.

- instance: Num BigInt (Exact arithmetic on integers of any size: nothing wraps. A negative exponent
gives `0`, except at the bases `1` and `-1`.)
- instance: Num Float (IEEE 754 double-precision arithmetic: each result is the nearest `Float`,
and one too large is an infinity.)
- instance: Num Float32 (IEEE 754 single-precision arithmetic: each result is rounded to the nearest
`Float32`, and one too large is an infinity.)
- instance: Num Int (Arithmetic on 32-bit integers, which wraps on every target:
`2147483647 + 1 == -2147483648`. `pow` squares and multiplies, wrapping as it
goes, so `2 ^ 32 == 0`; a negative exponent gives `0`, except at the bases
`1` and `-1`.)
- instance: Num Int16 (Arithmetic that wraps at 16 bits, as two's complement: the largest
`Int16` plus one is the smallest. `pow` squares and multiplies, wrapping as it
goes; a negative exponent gives `0`, except at the bases `1` and `-1`.)
- instance: Num Int64 (Arithmetic that wraps at 64 bits, as two's complement: the largest
`Int64` plus one is the smallest. `pow` squares and multiplies, wrapping as it
goes; a negative exponent gives `0`, except at the bases `1` and `-1`.)
- instance: Num Int8 (Arithmetic that wraps at 8 bits, as two's complement: the largest
`Int8` plus one is the smallest. `pow` squares and multiplies, wrapping as it
goes; a negative exponent gives `0`, except at the bases `1` and `-1`.)
- instance: Num UInt16 (Arithmetic that wraps at 16 bits: results are taken modulo 2^16, so
zero minus one is the largest `UInt16`. `fromInt` wraps a negative `Int` the
same way. `pow` squares and multiplies, wrapping as it goes.)
- instance: Num UInt32 (Arithmetic that wraps at 32 bits: results are taken modulo 2^32, so
zero minus one is the largest `UInt32`. `fromInt` wraps a negative `Int` the
same way. `pow` squares and multiplies, wrapping as it goes.)
- instance: Num UInt64 (Arithmetic that wraps at 64 bits: results are taken modulo 2^64, so
zero minus one is the largest `UInt64`. `fromInt` wraps a negative `Int` the
same way. `pow` squares and multiplies, wrapping as it goes.)
- instance: Num UInt8 (Arithmetic that wraps at 8 bits: results are taken modulo 2^8, so
zero minus one is the largest `UInt8`. `fromInt` wraps a negative `Int` the
same way. `pow` squares and multiplies, wrapping as it goes.)

```geng
(+) : Num a => a -> a -> a
```

(no comment)

- infix left 6
- the operator for the class method Num.add

```geng
(-) : Num a => a -> a -> a
```

(no comment)

- infix left 6
- the operator for the class method Num.sub

```geng
(*) : Num a => a -> a -> a
```

(no comment)

- infix left 7
- the operator for the class method Num.mul

```geng
(^) : Num a => a -> a -> a
```

(no comment)

- infix right 8
- the operator for the class method Num.pow

## Integers

`Integral` is the class of integer types: `//` truncates and `divFloor` floors,
each with the remainder that completes its division identity, and every one of
them is **total** — a zero divisor answers rather than crashing.

```geng
class Integral a where
    divFloor : a -> a -> a
    idiv : a -> a -> a
    modBy : a -> a -> a
    remainderBy : a -> a -> a
```

The types you can divide with `//`, take a remainder of, and ask for a
floor.

`Integral` is `Int` and the other integer types; `Fractional` is `Float` and
`Float32`. Nothing is in both, which is what the defaulting rule leans on:
`7 // 2` is an `Int` and `1 / 2` is a `Float` with neither written down.

`//` truncates toward zero, so `10 // 4` is `2` and `-5 // 4` is `0 - 1`, and
the remainder is discarded -- `3 // 4` gives what `truncate (3 / 4)` gives.

**Every member is total.** A zero divisor gets an answer rather than a crash,
and the answer is picked so the division identity survives it: `n // 0` is `0`
and `remainderBy 0 n` is `n`, because `n == (n // d) * d + remainderBy d n` at
`d == 0` reads `n == 0 + n`. With `0` as the remainder it would read `n == 0`.

`minInt // -1` wraps back to `minInt` the way every other integer operation
wraps: the true quotient `2147483648` has no 32-bit representation.

Each remainder is paired with the division it is the remainder of:

| pairing | division | remainder | identity |
|---|---|---|---|
| truncating | `//` | `remainderBy` | `n == (n // d) * d + remainderBy d n` |
| Euclidean | `divFloor` | `modBy` | `n == divFloor d n * d + modBy d n` |

Gren shipped both remainders and only one of the divisions, which is why the two
names never managed to explain themselves: one of them was the odd one out.

`modBy` is the one that behaves the way school arithmetic does at a negative
dividend, and a common trick is `modBy 2` to tell even from odd:

    Array.map (modBy 4) [ -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5 ]
        --             == [  3,  0,  1,  2,  3, 0, 1, 2, 3, 0, 1 ]

    Array.map (remainderBy 4) [ -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5 ]
        --                    == [ -1,  0, -3, -2, -1, 0, 1, 2, 3, 0, 1 ]

Daan Leijen's [Division and Modulus for Computer Scientists][dm] is the paper
behind both, and the table above is its two rows.

[dm]: https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/divmodnote-letter.pdf

- instance: Integral BigInt (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`.)
- instance: Integral Int (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`.
`-2147483648 // -1` wraps back to `-2147483648`.)
- instance: Integral Int16 (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`.
The smallest `Int16` divided by `-1` wraps back to itself.)
- instance: Integral Int64 (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`.
The smallest `Int64` divided by `-1` wraps back to itself.)
- instance: Integral Int8 (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`.
The smallest `Int8` divided by `-1` wraps back to itself.)
- instance: Integral UInt16 (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`. For an unsigned type
truncating and flooring agree.)
- instance: Integral UInt32 (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`. For an unsigned type
truncating and flooring agree.)
- instance: Integral UInt64 (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`. For an unsigned type
truncating and flooring agree.)
- instance: Integral UInt8 (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`. For an unsigned type
truncating and flooring agree.)

```geng
(//) : Integral a => a -> a -> a
```

(no comment)

- infix left 7
- the operator for the class method Integral.idiv

## Float

```geng
type Float
```

A `Float` is a [floating-point number][fp]. Valid syntax for floats includes:

    0
    42
    3.14
    0.1234
    6.022e23   -- == (6.022 * 10^23)
    6.022e+23  -- == (6.022 * 10^23)
    1.602e−19  -- == (1.602 * 10^-19)
    1e3        -- == (1 * 10^3) == 1000

**Historical Note:** The particular details of floats (e.g. `NaN`) are
specified by [IEEE 754][ieee] which is literally hard-coded into almost all
CPUs in the world. That means if you think `NaN` is weird, you must
successfully overtake Intel and AMD with a chip that is not backwards
compatible with any widely-used assembly language.

[fp]: https://en.wikipedia.org/wiki/Floating-point_arithmetic
[ieee]: https://en.wikipedia.org/wiki/IEEE_754

- instance: Eq Float (Equal when the two numbers are, with one change to IEEE: every NaN is
equal to every other NaN, so `==` is a true equivalence and agrees with
`compare`. `-0.0 == 0.0`, as in IEEE.)
- instance: Fractional Float (IEEE division: `1 / 0` is infinity and `0 / 0` is NaN. `isNaN` and
`isInfinite` answer as IEEE says.)
- instance: Num Float (IEEE 754 double-precision arithmetic: each result is the nearest `Float`,
and one too large is an infinity.)
- instance: Ord Float (Numeric order, with one change to IEEE: every NaN is equal to every other
and greater than every number, infinity included. So the order is total,
and a `Dict` or `Set` keyed by `Float` loses nothing.)

```geng
class Fractional a where
    fdiv : a -> a -> a
    fromFloat : Float -> a
    isInfinite : a -> Bool
    isNaN : a -> Bool
```

Floating-point division, and the two questions only a fractional type can be
asked.

    10 / 4 == 2.5

    11 / 4 == 2.75

    13 / 4 == 3.25

IEEE answers `isNaN` and `isInfinite`: a `NaN` is not equal to itself, and the
lawful `Eq` and `Ord` at `Float` are written over exactly these.

    isNaN (0 / 0) == True

    isNaN (1 / 0) == False -- infinity is a number

    isInfinite (1 / 0) == True

`fromFloat` is `Num`'s `fromInt` for a literal with a point in it: `x * 0.5` in
a `Fractional a` body is `x * fromFloat 0.5`.

- instance: Fractional Float (IEEE division: `1 / 0` is infinity and `0 / 0` is NaN. `isNaN` and
`isInfinite` answer as IEEE says.)
- instance: Fractional Float32 (IEEE division at single precision: `1 / 0` is infinity and `0 / 0` is NaN.)

```geng
(/) : Fractional a => a -> a -> a
```

(no comment)

- infix left 7
- the operator for the class method Fractional.fdiv

```geng
toFloat : Int -> Float
```

Convert an integer into a float. Useful when mixing `Int` and `Float`
values like this:

    halfOf : Int -> Float
    halfOf number =
        toFloat number / 2

It costs O(1).

## The sized numeric types

Geng has five more numeric types beside `Int` and `Float`, for the values
that have a width on the other side of an interface -- a file offset, a hash, a
protobuf field -- rather than a width the machine picked. Each is a member of
the same classes `Int` or `Float` is, so the operators do not change; the
module named after each type holds its bounds and its conversions. The four
narrow integers, `Int8`, `UInt8`, `Int16` and `UInt16`, are members too.

```geng
type Int64
```

A 64-bit signed integer: `-2^63` to `2^63 - 1`.

The rule for when to reach for one:

> An index into something in memory is an `Int`; the size, offset or position
> of something outside the process is an `Int64`.

So a file's byte size, a database row id and a timestamp in milliseconds are
`Int64`, and an `Array` index, a `String` length and a loop counter are `Int`.
The reason is cost rather than taste: an `Int64` is a `BigInt` when Geng
generates JavaScript, which is 20-30x an `Int` on arithmetic-dominated code, and
`Int` is what almost everything is.

Everything an `Int` can do an `Int64` can do -- it is a member of `Num`,
`Integral` and `Bitwise.Bits`, so `+`, `//`, `modBy` and `Bitwise.shiftLeftBy`
all work on one -- and [Int64](Int64) has the bounds and the conversions.

- instance: Eq Int64 (Equal when the two numbers are.)
- instance: Integral Int64 (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`.
The smallest `Int64` divided by `-1` wraps back to itself.)
- instance: Num Int64 (Arithmetic that wraps at 64 bits, as two's complement: the largest
`Int64` plus one is the smallest. `pow` squares and multiplies, wrapping as it
goes; a negative exponent gives `0`, except at the bases `1` and `-1`.)
- instance: Ord Int64 (Numeric order.)

```geng
type UInt32
```

A 32-bit unsigned integer: `0` to `2^32 - 1`.

The type for a value that is a bit pattern rather than a quantity: a hash, a
PCG generator's state, a protobuf fixed32, a colour channel packed four to a
word. Arithmetic on one wraps at `2^32` the way an `Int`'s wraps at `2^31`, and
both right shifts are the logical one, because there is no sign bit to
propagate.

`shiftRightZfBy 0` is **not** the way to get one from an `Int`. That idiom comes
from Gren, which has no such type, and it produces a value typed `Int` that no
32-bit signed integer can hold; [UInt32.fromIntWrap](UInt32#fromIntWrap) is
the conversion it was standing in for.

- instance: Eq UInt32 (Equal when the two numbers are.)
- instance: Integral UInt32 (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`. For an unsigned type
truncating and flooring agree.)
- instance: Num UInt32 (Arithmetic that wraps at 32 bits: results are taken modulo 2^32, so
zero minus one is the largest `UInt32`. `fromInt` wraps a negative `Int` the
same way. `pow` squares and multiplies, wrapping as it goes.)
- instance: Ord UInt32 (Numeric order, as unsigned values: zero is the least.)

```geng
type UInt64
```

A 64-bit unsigned integer: `0` to `2^64 - 1`.

`UInt32`'s reasons at twice the width, and `Int64`'s cost: it is a `BigInt` when
Geng generates JavaScript.

- instance: Eq UInt64 (Equal when the two numbers are.)
- instance: Integral UInt64 (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`. For an unsigned type
truncating and flooring agree.)
- instance: Num UInt64 (Arithmetic that wraps at 64 bits: results are taken modulo 2^64, so
zero minus one is the largest `UInt64`. `fromInt` wraps a negative `Int` the
same way. `pow` squares and multiplies, wrapping as it goes.)
- instance: Ord UInt64 (Numeric order, as unsigned values: zero is the least.)

```geng
type BigInt
```

An integer of any size: nothing about it wraps, because it has no width to
wrap at.

It is the type for a number past 64 bits -- an IPv6 address, a UUID, a hash, a
key -- and for arithmetic that must not overflow whatever the values are. A
fixed width is a question you put to one, or a refinement you write on it,
not a property it carries: `0 <= a && a < 2 ^ 128` says an address is 128
bits, and [BigInt.maskTo](BigInt#maskTo) wraps to a width where you want the
wrap.

It is a member of `Num` and `Integral`, so `+`, `*`, `//` and `modBy` work on
one, and not of `Bitwise.Bits`, whose shifts and counts need a width; its bit
operations and the rest are in [BigInt](BigInt). Each platform's own integer is
the representation: JavaScript's `BigInt`, an Erlang integer, and natively an
array of limbs the runtime owns.

- instance: Eq BigInt (Equal when the two numbers are, at any size.)
- instance: Integral BigInt (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`.)
- instance: Num BigInt (Exact arithmetic on integers of any size: nothing wraps. A negative exponent
gives `0`, except at the bases `1` and `-1`.)
- instance: Ord BigInt (Numeric order, at any size.)

```geng
type Float32
```

A 32-bit IEEE 754 binary floating-point number.

Every operation on one rounds to single precision, so a `Float32` holds what a
C `float` holds and nothing wider. It is the type for data that is single
precision on the other side of an interface -- a vertex buffer, an audio sample,
a protobuf `float` -- and not the type to compute in.
`Float` is the default for a reason: it is what the machine is fast at, and on
JavaScript a `Float32` is a `Float` with a rounding step after every operation.

- instance: Eq Float32 (Equal when the two numbers are, with every NaN equal to every other NaN,
as for `Float`.)
- instance: Fractional Float32 (IEEE division at single precision: `1 / 0` is infinity and `0 / 0` is NaN.)
- instance: Num Float32 (IEEE 754 single-precision arithmetic: each result is rounded to the nearest
`Float32`, and one too large is an infinity.)
- instance: Ord Float32 (Numeric order, with every NaN equal to every other and greater than every
number, as for `Float`.)

## The narrow integer types

Four more, for a field of a binary protocol or a foreign function's argument
that is eight or sixteen bits wide. They are members of `Num`, `Integral` and
`Bitwise.Bits` as the other integer types are, and arithmetic wraps at their
width. They convert through `Int` and nothing else: `Int8.toInt` widens, and
`Int8.fromInt` narrows, saturating.

```geng
type Int8
```

An 8-bit signed integer: `-128` to `127`.

- instance: Eq Int8 (Equal when the two numbers are.)
- instance: Integral Int8 (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`.
The smallest `Int8` divided by `-1` wraps back to itself.)
- instance: Num Int8 (Arithmetic that wraps at 8 bits, as two's complement: the largest
`Int8` plus one is the smallest. `pow` squares and multiplies, wrapping as it
goes; a negative exponent gives `0`, except at the bases `1` and `-1`.)
- instance: Ord Int8 (Numeric order.)

```geng
type UInt8
```

An 8-bit unsigned integer, a byte: `0` to `255`.

- instance: Eq UInt8 (Equal when the two numbers are.)
- instance: Integral UInt8 (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`. For an unsigned type
truncating and flooring agree.)
- instance: Num UInt8 (Arithmetic that wraps at 8 bits: results are taken modulo 2^8, so
zero minus one is the largest `UInt8`. `fromInt` wraps a negative `Int` the
same way. `pow` squares and multiplies, wrapping as it goes.)
- instance: Ord UInt8 (Numeric order, as unsigned values: zero is the least.)

```geng
type Int16
```

A 16-bit signed integer: `-32768` to `32767`.

- instance: Eq Int16 (Equal when the two numbers are.)
- instance: Integral Int16 (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`.
The smallest `Int16` divided by `-1` wraps back to itself.)
- instance: Num Int16 (Arithmetic that wraps at 16 bits, as two's complement: the largest
`Int16` plus one is the smallest. `pow` squares and multiplies, wrapping as it
goes; a negative exponent gives `0`, except at the bases `1` and `-1`.)
- instance: Ord Int16 (Numeric order.)

```geng
type UInt16
```

A 16-bit unsigned integer: `0` to `65535`.

- instance: Eq UInt16 (Equal when the two numbers are.)
- instance: Integral UInt16 (`//` and `remainderBy` truncate toward zero; `divFloor` and `modBy` round
toward negative infinity (see [`Integral`](#Integral)). A zero divisor gives
an answer, not a crash: `n // 0` is `0` and `remainderBy 0 n` is `n`. For an unsigned type
truncating and flooring agree.)
- instance: Num UInt16 (Arithmetic that wraps at 16 bits: results are taken modulo 2^16, so
zero minus one is the largest `UInt16`. `fromInt` wraps a negative `Int` the
same way. `pow` squares and multiplies, wrapping as it goes.)
- instance: Ord UInt16 (Numeric order, as unsigned values: zero is the least.)

## Equality

```geng
class Eq a where
    eq : a -> a -> Bool
```

Types whose values can be compared for equality.

Every transparent type derives this structurally, so there is rarely anything
to write. An abstract type asks for the structural answer with
`@derive(Eq)`, or supplies its own `instance Eq` when the structural answer
would be wrong -- which is what `Dict` and `Set` need.

- implicit instances: Eq Order
- instance: Eq BigInt (Equal when the two numbers are, at any size.)
- instance: Eq Bool (`True` equals `True` and `False` equals `False`.)
- instance: Eq Float (Equal when the two numbers are, with one change to IEEE: every NaN is
equal to every other NaN, so `==` is a true equivalence and agrees with
`compare`. `-0.0 == 0.0`, as in IEEE.)
- instance: Eq Float32 (Equal when the two numbers are, with every NaN equal to every other NaN,
as for `Float`.)
- instance: Eq Int (Equal when the two numbers are.)
- instance: Eq Int16 (Equal when the two numbers are.)
- instance: Eq Int64 (Equal when the two numbers are.)
- instance: Eq Int8 (Equal when the two numbers are.)
- instance: Eq UInt16 (Equal when the two numbers are.)
- instance: Eq UInt32 (Equal when the two numbers are.)
- instance: Eq UInt64 (Equal when the two numbers are.)
- instance: Eq UInt8 (Equal when the two numbers are.)

```geng
(==) : Eq a => a -> a -> Bool
```

(no comment)

- infix non 4
- the operator for the class method Eq.eq

```geng
(/=) : Eq a => a -> a -> Bool
```

Check if values are not &ldquo;the same&rdquo;.

So `(a /= b)` is the same as `(not (a == b))`.

- infix non 4

## Comparison

These functions work on any type with an `Ord` instance. That is numbers,
characters, strings and arrays of ordered things, and whatever a program
derives or writes an instance for.

```geng
class Ord a where
    compare : a -> a -> Order
```

Types whose values have a total ordering.

`Dict` keys and `Set` members are exactly the types that have an instance, and
`<`, `>`, `<=`, `>=`, `max`, `min` and `clamp` are all `compare` in disguise.

- implicit instances: Ord Order
- instance: Ord BigInt (Numeric order, at any size.)
- instance: Ord Bool (`False < True`.)
- instance: Ord Float (Numeric order, with one change to IEEE: every NaN is equal to every other
and greater than every number, infinity included. So the order is total,
and a `Dict` or `Set` keyed by `Float` loses nothing.)
- instance: Ord Float32 (Numeric order, with every NaN equal to every other and greater than every
number, as for `Float`.)
- instance: Ord Int (Numeric order.)
- instance: Ord Int16 (Numeric order.)
- instance: Ord Int64 (Numeric order.)
- instance: Ord Int8 (Numeric order.)
- instance: Ord UInt16 (Numeric order, as unsigned values: zero is the least.)
- instance: Ord UInt32 (Numeric order, as unsigned values: zero is the least.)
- instance: Ord UInt64 (Numeric order, as unsigned values: zero is the least.)
- instance: Ord UInt8 (Numeric order, as unsigned values: zero is the least.)

```geng
type Order
    = LT
    | EQ
    | GT
```

Represents the relative ordering of two things.
The relations are less than, equal to, and greater than.

- implicit instances: Eq Order, Ord Order

```geng
(<) : Ord a => a -> a -> Bool
```

(no comment)

- infix non 4

```geng
(>) : Ord a => a -> a -> Bool
```

`b < a`. Every `compare` is antisymmetric, `compare a b` is `GT` exactly
when `compare b a` is `LT` (NaN included: it sorts after every other value),
so `>`, `<=` and `>=` are `<` with the operands flipped or negated. At `Int`
that is one test where `GT`'s was two, `a < b` and then `b < a`.

- infix non 4

```geng
(<=) : Ord a => a -> a -> Bool
```

`not (b < a)`, as `gt` says.

- infix non 4

```geng
(>=) : Ord a => a -> a -> Bool
```

`not (a < b)`.

- infix non 4

```geng
max : Ord a => a -> a -> a
```

Find the larger of two values.

    max 42 12345678 == 12345678

    max "abc" "xyz" == "xyz"

It costs one `compare`.

- ownership: takes `x`
- ownership: takes `y`

```geng
min : Ord a => a -> a -> a
```

Find the smaller of two values.

    min 42 12345678 == 42

    min "abc" "xyz" == "abc"

It costs one `compare`.

- ownership: takes `x`
- ownership: takes `y`

```geng
clamp : Ord a => a -> a -> a -> a
```

Clamps a value within a given range. With the expression
`clamp 100 200 x` the results are as follows:

    100     if x < 100
     x      if 100 <= x < 200
    200     if 200 <= x

It costs at most two `compare`s.

- ownership: takes `low`
- ownership: takes `high`
- ownership: takes `value`

## Booleans

```geng
type Bool
    = True
    | False
```

A “Boolean” value. It can either be `True` or `False`.

**Note:** Programmers coming from JavaScript, Java, etc. tend to reach for
boolean values way too often in Geng. Using a [union type][ut] is often clearer
and more reliable. You can learn more about this from Jeremy [here][jf] or
from Richard [here][rt].

[ut]: https://guide.gren-lang.org/types/union_types.html
[jf]: https://youtu.be/6TDKHGtAxeg?t=1m25s
[rt]: https://youtu.be/IcgmSRJHu_8?t=1m14s

- instance: Eq Bool (`True` equals `True` and `False` equals `False`.)
- instance: Ord Bool (`False < True`.)

```geng
not : Bool -> Bool
```

Negate a boolean value.

    not True == False

    not False == True

It costs O(1).

```geng
(&&) : Bool -> Bool -> Bool
```

The logical AND operator. `True` if both inputs are `True`.

    True && True == True

    True && False == False

    False && True == False

    False && False == False

**Note:** When used in the infix position, like `(left && right)`, the operator
short-circuits. This means if `left` is `False` we do not bother evaluating `right`
and just return `False` overall.

- infix right 3

```geng
(||) : Bool -> Bool -> Bool
```

The logical OR operator. `True` if one or both inputs are `True`.

    True || True == True

    True || False == True

    False || True == True

    False || False == False

**Note:** When used in the infix position, like `(left || right)`, the operator
short-circuits. This means if `left` is `True` we do not bother evaluating `right`
and just return `True` overall.

- infix right 2

```geng
xor : Bool -> Bool -> Bool
```

The exclusive-or operator. `True` if exactly one input is `True`.

    xor True True == False

    xor True False == True

    xor False True == True

    xor False False == False

It costs O(1).

## Append Strings and Arrays

```geng
class Appendable a where
    append : a -> a -> a
```

The types `++` puts together, by way of `append`, which is what `++` is:

    "hello" ++ "world" == "helloworld"

    [ 1, 1, 2 ] ++ [ 3, 5, 8 ] == [ 1, 1, 2, 3, 5, 8 ]


An ordinary open class: `String` and `Array a` are its two instances
because they are the two `core` declares, not because the compiler knows their
names. `++` is `append`, so a use of the operator picks its instance from the
type at that use, and what used to decide it — a `typeof` test inside the kernel
— is gone.

```geng
(++) : Appendable a => a -> a -> a
```

(no comment)

- infix right 5
- the operator for the class method Appendable.append

## Function Helpers

```geng
identity : a -> a
```

Given a value, returns exactly the same value. This is called
[the identity function](https://en.wikipedia.org/wiki/Identity_function).

It costs O(1).

- ownership: takes `x`

```geng
(<|) : (a -> b) -> a -> b
```

Saying `f <| x` is exactly the same as `f x`.

It can help you avoid parentheses, which can be nice sometimes. Maybe you want
to apply a function to a `case` expression? That sort of thing.

- infix right 0

```geng
(|>) : a -> (a -> b) -> b
```

Saying `x |> f` is exactly the same as `f x`.

It is called the “pipe” operator because it lets you write “pipelined” code.
For example, say we have a `sanitize` function for turning user input into
integers:

    -- BEFORE
    sanitize : String -> Maybe Int
    sanitize input =
        String.toInt (String.trim input)

We can rewrite it like this:

    -- AFTER
    sanitize : String -> Maybe Int
    sanitize input =
        input
            |> String.trim
            |> String.toInt

Totally equivalent! I recommend trying to rewrite code that uses `x |> f`
into code like `f x` until there are no pipes left. That can help you build
your intuition.

**Note:** This can be overused! I think folks find it quite neat, but when you
have three or four steps, the code often gets clearer if you break out a
top-level helper function. Now the transformation has a name. The arguments are
named. It has a type annotation. It is much more self-documenting that way!
Testing the logic gets easier too. Nice side benefit!

- infix left 0

```geng
(<<) : (b -> c) -> (a -> b) -> a -> c
```

Function composition, passing results along in the suggested direction. For
example, the following code checks if the result of rounding a float is odd:

    not << isEven << round

You can think of this operator as equivalent to the following:

    (g << f) == (\x -> g (f x))

So our example expands out to something like this:

    \n -> not (isEven (round n))

- infix left 9

```geng
(>>) : (a -> b) -> (b -> c) -> a -> c
```

Function composition, passing results along in the suggested direction. For
example, the following code checks if the result of rounding a float is odd:

    round >> isEven >> not

- infix right 9

```geng
type Never
```

A value that can never happen! For context:

  - The boolean type `Bool` has two values: `True` and `False`
  - The never type `Never` has no values!

You may see it in the wild in `Html Never` which means this HTML will never
produce any messages. You would need to write an event handler like
`onClick ??? : Attribute Never` but how can we fill in the question marks?!
So there cannot be any event handlers on that HTML.

You may also see this used with tasks that never fail, like `Task Never ()`.

The `Never` type is useful for restricting _arguments_ to a function. Maybe my
API can only accept HTML without event handlers, so I require `Html Never` and
users can give `Html msg` and everything will go fine. Generally speaking, you
do not want `Never` in your return types though.

```geng
never : Never -> a
```

A function that can never be called. Seems extremely pointless, but it
_can_ come in handy. Imagine you have some HTML that should never produce any
messages. And say you want to use it in some other HTML that _does_ produce
messages. You could say:

    import Html exposing (..)

    embedHtml : Html Never -> Html msg
    embedHtml staticStuff =
        div []
            [ text "hello"
            , Html.map never staticStuff
            ]

So the `never` function is basically telling the type system, make sure no one
ever calls me!

It costs nothing, since no value of `Never` exists to call it with.
