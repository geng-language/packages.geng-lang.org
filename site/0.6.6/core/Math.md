## Math  (core 7.4.2)

Builds for every target.

Functions for doing math.

## Costs

Costs are per call, and every function here is O(1). `sqrt` and the four
roundings are the host's own operations; `cos`, `sin`, `tan`, `acos`, `asin`,
`atan`, `atan2` and `logBase` are fdlibm's C ported to Geng, the same code on
every target so that their answers are the same bits everywhere, and that costs
a constant factor over the host's own: measured on node 22 and OTP 27 in
2026-09, they were 1.0 to 5.6 times the host's on JavaScript and 16.7 to 78.5
times on the BEAM, before much of the BEAM backend's later work, so the BEAM's
ratios may have moved. Natively the same Geng is compiled to C, and it has not
been measured against libm.

```geng
round : Float -> Int
```

Round a number to the nearest integer, **saturating** at `Int`'s bounds.

    round 1.0 == 1

    round 1.2 == 1

    round 1.5 == 2

    round 1.8 == 2

    round -1.2 == -1

    round -1.5 == -1

    round -1.8 == -2

A tie goes towards positive infinity, which is why `round -1.5` is `-1` rather
than `-2`. An answer that does not fit in an `Int` saturates, the same at all
four of these:

    round 1.0e30 == 2147483647

    round (0 / 0) == 0

It costs O(1): a floor, a comparison and a saturating conversion.

```geng
floor : Float -> Int
```

Floor function, rounding down, **saturating** at `Int`'s bounds.

    floor 1.0 == 1

    floor 1.2 == 1

    floor 1.5 == 1

    floor 1.8 == 1

    floor -1.2 == -2

    floor -1.5 == -2

    floor -1.8 == -2

    floor -1.0e30 == -2147483648

It costs O(1): a floor and a saturating conversion.

```geng
ceiling : Float -> Int
```

Ceiling function, rounding up, **saturating** at `Int`'s bounds.

    ceiling 1.0 == 1

    ceiling 1.2 == 2

    ceiling 1.5 == 2

    ceiling 1.8 == 2

    ceiling -1.2 == -1

    ceiling -1.5 == -1

    ceiling -1.8 == -1

It costs O(1): a ceiling and a saturating conversion.

```geng
truncate : Float -> Int
```

Truncate a number, rounding towards zero, **saturating** at `Int`'s bounds.

    truncate 1.0 == 1

    truncate 1.2 == 1

    truncate 1.5 == 1

    truncate 1.8 == 1

    truncate -1.2 == -1

    truncate -1.5 == -1

    truncate -1.8 == -1

It costs O(1): a truncation and a saturating conversion.

```geng
abs : (Num a, Ord a) => a -> a
```

Get the [absolute value][abs] of a number.

    abs 16 == 16

    abs -4 == 4

    abs -8.5 == 8.5

    abs 3.14 == 3.14

    abs -0.0 == 0.0

At an integer type it wraps like everything else, so `abs minInt` is `minInt`.
At a float it is IEEE's answer in every way a comparison can see, `-0.0`
included; the one thing it does not do is clear the sign bit of a negative
`NaN`, which only `Math.toBits` could show.

[abs]: https://en.wikipedia.org/wiki/Absolute_value

It costs O(1): one comparison and at most one subtraction.

- ownership: takes `n`

```geng
sqrt : Float -> Float
```

Take the square root of a number.

    sqrt 4 == 2

    sqrt 9 == 3

    sqrt 16 == 4

    sqrt 25 == 5

It costs O(1): the host's square root.

```geng
logBase : Float -> Float -> Float
```

Calculate the logarithm of a number with a given base.

    logBase 10 100 == 2

    logBase 2 256 == 8

It costs one fdlibm `log10` when the base is 10 and two fdlibm `log`s and a
division otherwise, a constant factor over the host's own.

The first four are `Float -> Int`, and they **saturate**: a value too large for
an `Int` becomes `2147483647`, one too small becomes `-2147483648`, and a `NaN`
becomes `0`. The same four exist at each of the other integer widths, in that
width's own module --
[Int64.round](Int64#round), [UInt32.floor](UInt32#floor) and so on -- and
these are the `Int` ones because `Int` has no module of its own.

`modBy` and `remainderBy` used to be here and are `Basics`'s now: they are
`Integral`'s methods, so they live where the class does, beside the `//` and
`divFloor` each of them is the remainder of.


## Constants

```geng
e : Float
```

An approximation of e.

It costs O(1): it is a constant.

```geng
pi : Float
```

An approximation of pi.

It costs O(1): it is a constant.

```geng
maxSafeInteger : Float
```

The largest integer a `Float` holds exactly: 2^53 - 1.

A `Float` is an IEEE 754 double on every backend, and above this value the
integers stop being consecutive -- 2^53 and 2^53 + 1 are the same `Float`. So
this is the bound on doing integer arithmetic in a `Float` at all, which is what
a number arriving from JavaScript is.

**It is a `Float` and not an `Int`**, because an `Int` is 32 bits and
9007199254740991 is not one. If what you want is the largest `Int`, it is
2147483647; if you want a 64-bit one, [Int64.maxValue](Int64#maxValue) is that.

It costs O(1): it is a constant.

```geng
minSafeInteger : Float
```

The smallest integer a `Float` holds exactly: -(2^53 - 1). See
[maxSafeInteger](#maxSafeInteger), which this is the mirror of.

It costs O(1): it is a constant.

```geng
maxFloat : Float
```

The largest `Float` value.

It costs O(1): it is a constant.

```geng
minFloat : Float
```

The smallest `Float` value.

It costs O(1): it is a constant.

## Angles

```geng
degrees : Float -> Float
```

Convert degrees to standard Geng angles (radians).

    degrees 180 == 3.141592653589793

It costs O(1): a multiplication and a division.

```geng
radians : Float -> Float
```

Convert radians to standard Geng angles (radians).

    radians pi == 3.141592653589793

It costs O(1): it answers its argument.

```geng
turns : Float -> Float
```

Convert turns to standard Geng angles (radians). One turn is equal to 360°.

    turns (1 / 2) == 3.141592653589793

It costs O(1): one multiplication.

## Trigonometry

```geng
cos : Float -> Float
```

Figure out the cosine given an angle in radians.

    cos (degrees 60) == 0.5000000000000001

    cos (turns (1 / 6)) == 0.5000000000000001

    cos (radians (pi / 3)) == 0.5000000000000001

    cos (pi / 3) == 0.5000000000000001

It costs O(1): fdlibm's `cos` in Geng, a constant factor over the host's own.

```geng
sin : Float -> Float
```

Figure out the sine given an angle in radians.

    sin (degrees 30) == 0.49999999999999994

    sin (turns (1 / 12)) == 0.49999999999999994

    sin (radians (pi / 6)) == 0.49999999999999994

    sin (pi / 6) == 0.49999999999999994

It costs O(1): fdlibm's `sin` in Geng, a constant factor over the host's own.

```geng
tan : Float -> Float
```

Figure out the tangent given an angle in radians.

    tan (degrees 45) == 0.9999999999999999

    tan (turns (1 / 8)) == 0.9999999999999999

    tan (radians (pi / 4)) == 0.9999999999999999

    tan (pi / 4) == 0.9999999999999999

It costs O(1): fdlibm's `tan` in Geng, a constant factor over the host's own.

```geng
acos : Float -> Float
```

Figure out the arccosine for `adjacent / hypotenuse` in radians:

    acos (1 / 2) == 1.0471975511965979 -- 60° or pi/3 radians

It costs O(1): fdlibm's `acos` in Geng, a constant factor over the host's own.

```geng
asin : Float -> Float
```

Figure out the arcsine for `opposite / hypotenuse` in radians:

    asin (1 / 2) == 0.5235987755982989 -- 30° or pi/6 radians

It costs O(1): fdlibm's `asin` in Geng, a constant factor over the host's own.

```geng
atan : Float -> Float
```

This helps you find the angle (in radians) to an `(x,y)` coordinate, but
in a way that is rarely useful in programming. **You probably want
[`atan2`](#atan2) instead!**

This version takes `y/x` as its argument, so there is no way to know whether
the negative signs comes from the `y` or `x` value. So as we go counter-clockwise
around the origin from point `(1,1)` to `(1,-1)` to `(-1,-1)` to `(-1,1)` we do
not get angles that go in the full circle:

    atan (1 / 1) == 0.7853981633974483 --  45° or   pi/4 radians

    atan (1 / -1) == -0.7853981633974483 -- 315° or 7*pi/4 radians

    atan (-1 / -1) == 0.7853981633974483 --  45° or   pi/4 radians

    atan (-1 / 1) == -0.7853981633974483 -- 315° or 7*pi/4 radians

Notice that everything is between `pi/2` and `-pi/2`. That is pretty useless
for figuring out angles in any sort of visualization, so again, check out
[`atan2`](#atan2) instead!

It costs O(1): fdlibm's `atan` in Geng, a constant factor over the host's own.

```geng
atan2 : Float -> Float -> Float
```

This helps you find the angle (in radians) to an `(x,y)` coordinate.
So rather than saying `atan (y/x)` you say `atan2 y x` and you can get a full
range of angles:

    atan2 1 1 == 0.7853981633974483 --  45° or   pi/4 radians

    atan2 1 -1 == 2.356194490192345 -- 135° or 3*pi/4 radians

    atan2 -1 -1 == -2.356194490192345 -- 225° or 5*pi/4 radians

    atan2 -1 1 == -0.7853981633974483 -- 315° or 7*pi/4 radians

It costs O(1): fdlibm's `atan2` in Geng, a constant factor over the host's own.

## Bits

A `Float`'s 64 bits, read as a number and written back. This is the pair the
shortest-digit algorithm that prints a `Float` starts from. The fdlibm port
that makes `sin` and its neighbours the same on every backend reads the same
bits a 32-bit word at a time, through three primitives of its own, since a
`UInt64` is a `BigInt` on JavaScript and cost it half its time there.

It is here, rather than split between this module and
[UInt64](UInt64), because neither half is a conversion: **a reinterpretation
changes no value, so the two directions are one operation and live together**.
[Float32.toBits](Float32#toBits) is the same pair at single precision.

```geng
toBits : Float -> UInt64
```

A `Float`'s IEEE 754 bit pattern, as a `UInt64`: one sign bit, eleven of
exponent, fifty-two of mantissa.

    Math.toBits 1.0 == 4607182418800017408

    Math.toBits 0.0 == 0

    Math.toBits -0.0 == 9223372036854775808

The last of those is the difference between the two zeros, which is the one
place `==` cannot see it.

It costs O(1), a reinterpretation of the bits, which on JavaScript builds a
`BigInt`.

```geng
fromBits : UInt64 -> Float
```

The `Float` with these 64 bits. The inverse of [toBits](#toBits), and total:
every bit pattern is a float, including the ones that are `NaN`.

    Math.fromBits 4607182418800017408 == 1.0

**Every `NaN` bit pattern is the same `NaN` to a Geng program**: there is
one, and which of the payloads survives a round trip through these two functions
is the host's business rather than the language's.

It costs O(1), a reinterpretation of the bits, read from a `BigInt` on
JavaScript.
