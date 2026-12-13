## BigInt  (core 7.4.2)

Builds for every target.

What an integer of any size can do beyond `+`, `-`, `*`, `//` and the
comparisons, and the fixed-width views of one if you need them.

The **type** is [Basics.BigInt](Basics#BigInt), as an `Int64`'s is
`Basics.Int64`. An `Int` is 32 bits and an `Int64` is 64, and past either one
the arithmetic wraps. That is fine until you are working out what a `uint64`
did plus one, or reading a number nobody promised would fit, and then it is the
whole problem. A `BigInt` has no width. Instead, it has a way to ask for one:

    -- what does this look like as a uint64?
    BigInt.maskTo 64 x

    -- ...and as an int64?
    BigInt.toSigned 64 x

    -- would it have overflowed?
    BigInt.fitsSigned 64 x

The width is a question you put to a value, not a property the value carries
around and can silently violate.

This module was `gren-bignum`'s, and keeps its names, its argument order and
its answers; in `core` it is built on each platform's own integer.



## Making them

```geng
zero : BigInt
```

Zero. It is also the divisor that makes every division in this module
return `Nothing`.

```geng
one : BigInt
```

One. Mostly the step: `x |> add one` and `x |> subBy one`. It is also the
empty product, so `powBy 0` returns it for any base.

```geng
fromInt : Int -> BigInt
```

An ordinary `Int`.

```geng
toInt : BigInt -> Maybe Int
```

Back to an `Int`, when it fits in one, which means from `-2^31` to
`2^31 - 1`. Anything outside that is `Nothing`, not a number that is almost
right.

- refinement: argument 1 is `value`
- refinement: the result `r`: Maybe.isJust r == BigInt.fitsSigned 32 value
- refinement: the result, each element `n`: BigInt.fromInt n == value

```geng
toIntProven : BigInt -> Int
```

Back to an `Int`, for a value known to fit in one: what `toInt` answers
`Just` of, with no `Maybe`.

    toIntProven (fromInt 42) == 42

- refinement: argument 1 `value`: BigInt.fitsSigned 32 value
- refinement: the result `r`: BigInt.fromInt r == value

```geng
fromInt64 : Int64 -> BigInt
```

An `Int64`, every one of them exactly, `Int64.minValue` included.

```geng
toInt64 : BigInt -> Maybe Int64
```

Back to an `Int64`, when it fits in one, which means from `-2^63` to
`2^63 - 1`.

```geng
fromFloat : Float -> Maybe BigInt
```

Truncate a `Float` toward zero. `NaN` and the infinities are `Nothing`.
Everything else has an exact integer part, however large, because past a
certain exponent a double *is* an integer.

Toward zero rather than floored, the same split as [`quotRemBy`](#quotRemBy)
against [`divModBy`](#divModBy):

    BigInt.fromFloat -3.7 --> Just (BigInt.fromInt -3)

The result is exact, not approximate. Example:

    BigInt.fromFloat 1.0e30 |> Maybe.map BigInt.toString
    --> Just "1000000000000000019884624838656"

Those trailing digits are not noise. That is the integer the double has held
all along, and this is the function that shows you which one you actually
have. [`toFloat`](#toFloat) is the direction that loses it again.

```geng
toFloat : BigInt -> Float
```

To a `Float`, rounded to the nearest one, which is exact up to 2^53 and
`Infinity` past the largest.

This is the lossy half of the round trip, and above 2^53 it is lossy quietly:

    BigInt.toFloat (BigInt.add big BigInt.one) == BigInt.toFloat big
    -- True for big = 2^64, and nothing says the one went missing

[`fromFloat`](#fromFloat) loses nothing going the other way, so a value
survives a round trip through a `String` but not through a `Float`. If you
need to store one, store the string.

## Reading and writing

```geng
fromString : String -> Maybe BigInt
```

Read a number written the way it would be in source: an optional sign, then
`0x`, `0b` or `0o` and its digits, or plain decimal.

The sign may be `+` as well as `-`, so a number that arrives written `+5`
reads as five rather than as nothing. It comes before the prefix, and there
is at most one of it: `+0xff` is 255, and `++5` and `+ 5` are both `Nothing`.

An underscore between two digits is ignored, so `0xdead_beef` and
`1_000_000` both parse, and so does `1__000`. An underscore anywhere else is
not a separator, so `_1`, `1_` and `0x_ff` are `Nothing`.

    BigInt.fromString "0b1010" --> Just (BigInt.fromInt 10)

    BigInt.fromString "-0xff" --> Just (BigInt.fromInt -255)

    BigInt.fromString "+5" --> Just (BigInt.fromInt 5)

    BigInt.fromString "12 apples" --> Nothing

```geng
toString : BigInt -> String
```

Decimal, with a leading `-` when negative.

```geng
fromStringWithBase : Int -> String -> Maybe BigInt
```

Read a number in a base from 2 to 36, with an optional sign and no prefix.
Underscores between digits are ignored here too.

```geng
toStringWithBase : Int -> BigInt -> String
```

In a base from 2 to 36, with digits `0`-`9` then `a`-`z`, and a leading `-`
when negative. No prefix: `toStringWithBase 16` gives `"ff"`, not `"0xff"`.

A negative number is written with a sign rather than as two's complement, so
`toStringWithBase 16 (fromInt -255)` is `"-ff"`. If you want the bit pattern
a machine would show for a 64-bit value, apply [`maskTo`](#maskTo) first; that
is what it is for.

Anything outside 2 to 36 gives `""`.

## Reading text you did not write

```geng
fromStringWithin : Int -> String -> Result Error BigInt
```

[`fromString`](#fromString) with a ceiling on how many digits the number
may have, for text that comes from somewhere you do not control:
`fromStringWithin limit text`.

The plain `fromString` does what it is told. A string of a million digits is
a million-digit number, and parsing it costs time that grows with the square
of its length. When the text is untrusted, say how big a number you are
prepared to accept, and anything longer is refused before any arithmetic
starts:

    BigInt.fromStringWithin 20 "18446744073709551615"
        |> Result.map BigInt.toString
    --> Ok "18446744073709551615"

    BigInt.fromStringWithin 20 "123456789012345678901"
    --> Err (BigInt.TooLong { digits = 21, limit = 20 })

    BigInt.fromStringWithin 20 "twelve"
    --> Err BigInt.NotANumber

The digits are counted in the base the text is written in, after the sign,
the prefix, any separators and any leading zeroes, so `0x0000ff` is two
digits. Zero is one digit. A limit below one refuses everything. Malformed
text is `NotANumber` whatever its length.

```geng
fromStringWithBaseWithin : Int -> Int -> String -> Result Error BigInt
```

[`fromStringWithBase`](#fromStringWithBase) with the same ceiling as
[`fromStringWithin`](#fromStringWithin): `fromStringWithBaseWithin base limit
text`. The digits are counted in `base`, so the same limit admits a longer
number in hexadecimal than in binary.

    BigInt.fromStringWithBaseWithin 16 4 "dead"
        |> Result.map BigInt.toString
    --> Ok "57005"

    BigInt.fromStringWithBaseWithin 2 4 "11111"
    --> Err (BigInt.TooLong { digits = 5, limit = 4 })

A base outside 2 to 36 is `NotANumber`, as it is `Nothing` for the plain
function.

```geng
type Error
    = NotANumber
    | TooLong { digits : Int, limit : Int }
```

Why [`fromStringWithin`](#fromStringWithin) refused.

`NotANumber` is everything the plain [`fromString`](#fromString) returns
`Nothing` for. `TooLong` is a well-formed number that needs more digits than
the limit allows, and it says how many.

- implicit instances: Eq Error, Ord Error

## Arithmetic

```geng
add : BigInt -> BigInt -> BigInt
```

Add. Commutative, so no `By`.

```geng
subBy : BigInt -> BigInt -> BigInt
```

Subtract the first from the second: `subBy b a` is `a - b`.

    a |> BigInt.subBy one

```geng
mul : BigInt -> BigInt -> BigInt
```

Multiply, exactly, however big the answer gets. Commutative, so no `By`.

```geng
negate : BigInt -> BigInt
```

Flip the sign. `negate zero` is `zero`: there is only ever one.

```geng
abs : BigInt -> BigInt
```

Drop the sign.

This one cannot fail. `abs` of the most negative value is the classic
fixed-width bug: there is no positive `Int.minValue` to return, so it comes
back negative. A `BigInt` has no most negative value, so the bug has nowhere
to happen.

```geng
powBy : Int -> BigInt -> BigInt
```

Raise to an exponent: `powBy exponent base`.

A negative exponent is not an error. It gives the truncated integer answer,
the same as every other division in this module: two to the minus three is an
eighth, truncated to zero; one to any negative exponent is one; and zero to a
negative exponent, the only genuinely undefined case, is zero.

    BigInt.fromInt 2 |> BigInt.powBy 10 --> BigInt.fromInt 1024

## Dividing

There are two, because C and Python define division differently and you are
usually checking one of them. Each comes in three forms: the pair, and either
half on its own.

```geng
quotRemBy : BigInt -> BigInt -> Maybe { quotient : BigInt, remainder : BigInt }
```

Divide, truncating toward zero, so the remainder takes the sign of the
dividend: `quotRemBy divisor dividend`. This is C's `/` and `%`, and Geng's own
`//` and `remainderBy`.

`-7 / 2` is `-3` remainder `-1` here.

`Nothing` when the divisor is zero, which is the only way it can fail.

```geng
quotBy : BigInt -> BigInt -> Maybe BigInt
```

The quotient alone, truncating toward zero: `quotBy divisor dividend`.

    BigInt.fromInt -7 |> BigInt.quotBy (BigInt.fromInt 2)
    --> Just (BigInt.fromInt -3)

`Nothing` when the divisor is zero.

```geng
remainderBy : BigInt -> BigInt -> Maybe BigInt
```

The remainder alone, taking the sign of the dividend:
`remainderBy divisor dividend`. This is `remainderBy`.

    BigInt.fromInt -7 |> BigInt.remainderBy (BigInt.fromInt 2)
    --> Just (BigInt.fromInt -1)

`Nothing` when the divisor is zero.

```geng
divModBy : BigInt -> BigInt -> Maybe { quotient : BigInt, modulus : BigInt }
```

Divide, flooring, so the modulus takes the sign of the divisor:
`divModBy divisor dividend`. This is Python's `//` and `%`, and Geng's own
`modBy`.

`-7 / 2` is `-4` modulus `1` here.

The two differ only when exactly one operand is negative. Which one you want
depends on whether you are checking C or Python, so both are here.

```geng
divBy : BigInt -> BigInt -> Maybe BigInt
```

The floored quotient alone: `divBy divisor dividend`. Python's `//`.

    BigInt.fromInt -7 |> BigInt.divBy (BigInt.fromInt 2)
    --> Just (BigInt.fromInt -4)

`Nothing` when the divisor is zero.

```geng
modBy : BigInt -> BigInt -> Maybe BigInt
```

The modulus alone, taking the sign of the divisor: `modBy divisor
dividend`. This is `modBy`, and it is the one to reach for when the question
is divisibility, because its answer is zero or has the divisor's sign and
never the dividend's.

    BigInt.fromInt -7 |> BigInt.modBy (BigInt.fromInt 2)
    --> Just (BigInt.fromInt 1)

`Nothing` when the divisor is zero.

## Comparing

```geng
compare : BigInt -> BigInt -> Order
```

How the first compares to the second, the way `Basics.compare` does.

```geng
isZero : BigInt -> Bool
```

Whether this is zero. `x == BigInt.zero` gives the same answer.

```geng
isNegative : BigInt -> Bool
```

Zero is not negative.

```geng
isEven : BigInt -> Bool
```

Whether this is a multiple of two. Zero is, and the sign does not come
into it: `-7` is odd for the same reason `7` is.

```geng
isOdd : BigInt -> Bool
```

Whether this is not a multiple of two.

    BigInt.isOdd (BigInt.fromInt -7) --> True

```geng
max : BigInt -> BigInt -> BigInt
```

The larger of the two, standing in for `Basics.max`.

```geng
min : BigInt -> BigInt -> BigInt
```

The smaller of the two, standing in for `Basics.min`.

## Bits

These read a value as two's complement of unbounded width: a negative number
is an infinite run of one bits with its magnitude at the bottom. It is the only
reading under which `complement 5 == -6` without anybody having said how wide
the number is.

```geng
and : BigInt -> BigInt -> BigInt
```

Bitwise AND.

```geng
or : BigInt -> BigInt -> BigInt
```

Bitwise OR.

```geng
xor : BigInt -> BigInt -> BigInt
```

Bitwise XOR.

```geng
complement : BigInt -> BigInt
```

Flip every bit, which for a number with no width is exactly `-x - 1`.

    BigInt.complement (BigInt.fromInt 5) --> BigInt.fromInt -6

```geng
shiftLeftBy : Int -> BigInt -> BigInt
```

Shift left, which is multiplication by 2^count and never loses
anything. A negative count shifts the other way.

```geng
shiftRightBy : Int -> BigInt -> BigInt
```

Shift right *arithmetically*: the sign is kept and the result is floored,
so `-1` shifted right stays `-1` rather than becoming `0`. That is what a
machine's arithmetic shift does and what two's complement means. The truncating
version is [`quotRemBy`](#quotRemBy) with 2^count. A negative count
shifts the other way.

```geng
bitLength : BigInt -> Int
```

How many bits the magnitude needs; zero for zero. The sign is not counted,
because a `BigInt` has no width for a sign bit to live in.

    BigInt.fromInt 255 |> BigInt.bitLength --> 8

```geng
popCount : BigInt -> Int
```

How many bits of the *magnitude* are set. Counting a negative number's bits
would mean counting an infinite run of ones, so this counts the magnitude's and
says so; [`maskTo`](#maskTo) first if that is not what you meant.

## Widths

```geng
maskTo : Int -> BigInt -> BigInt
```

The low `width` bits, as a number that is never negative, which is what
reading a value as an unsigned integer of that width means.

    BigInt.fromInt -1 |> BigInt.maskTo 64 |> BigInt.toString
        --> "18446744073709551615"

```geng
toSigned : Int -> BigInt -> BigInt
```

The low `width` bits read as two's complement, which is what reading a
value as a signed integer of that width means.

    BigInt.fromString "0xFFFFFFFFFFFFFFFF"
        |> Maybe.map (BigInt.toSigned 64)
        --> Just (BigInt.fromInt -1)

```geng
fitsSigned : Int -> BigInt -> Bool
```

Would this survive being stored in a signed integer of this width? That
is, is it within `-2^(width-1)` to `2^(width-1) - 1`?

```geng
fitsUnsigned : Int -> BigInt -> Bool
```

Would this survive being stored in an unsigned integer of this width?

## A note on argument order

Wherever the order of the operands matters, the subject comes **last**. This
matches `modBy`, `remainderBy` and `Bitwise.shiftLeftBy`:

    a |> BigInt.subBy one -- a - 1

    a |> BigInt.quotRemBy (BigInt.fromInt 2) -- a / 2

    a |> BigInt.shiftLeftBy 8 -- a << 8

`compare` is the exception. It stands in for `Basics.compare`, so it takes its
arguments in the same order that one does.


## Costs

`add`, `subBy`, `negate`, the comparisons and the bit operations cost time in
proportion to the numbers' sizes; `mul` and the divisions in proportion to the
product of the two. Writing and reading text is quadratic in the number of
digits, and [`fromStringWithin`](#fromStringWithin) is how to bound that for
text you did not write.
