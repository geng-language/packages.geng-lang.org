## Bitwise  (core 7.4.2)

Builds for every target.

Functions for doing [bitwise operations](https://en.wikipedia.org/wiki/Bitwise_operation).

## Costs

Costs are per call, and every function here is O(1) at every type. The logical
operations are one machine operation each; a shift is one as well, with a
comparison or two that clamp its count, which constant folding removes
where the count is a literal. At `Int64` and `UInt64` on JavaScript each is a
`BigInt` operation, a shift count widened to a `BigInt` first, and on the BEAM
a 64-bit value beyond 2^59 in magnitude is a bignum on the heap.

- `and`: It costs O(1).
- `or`: It costs O(1).
- `xor`: It costs O(1).
- `complement`: It costs O(1).
- `shiftLeftBy`: It costs O(1): one shift, and a clamp of the count.
- `shiftRightBy`: It costs O(1): one shift, and a clamp of the count.
- `shiftRightZfBy`: It costs O(1): one shift, and a clamp of the count.
- `popCount`: It costs O(1): one instruction natively where the machine has
  one, a dozen operations on JavaScript (on each 32-bit half at `Int64` and
  `UInt64`), and on the BEAM a step for each one bit, at most the width.

```geng
class Bits a where
    and : a -> a -> a
    complement : a -> a
    or : a -> a -> a
    popCount : a -> Int
    shiftLeftBy : Int -> a -> a
    shiftRightBy : Int -> a -> a
    shiftRightZfBy : Int -> a -> a
    xor : a -> a -> a
```

The types you can do bitwise arithmetic on: `Int`, `Int64`, `UInt32`,
`UInt64`, and the four narrow ones, `Int8`, `UInt8`, `Int16` and `UInt16`.

A fourth closed class beside `Num`, `Integral` and `Fractional`, and it exists
because Geng has eight fixed-width integer types where Gren had one: a
popcount, a bitset or a protobuf varint helper should be writable once rather
than copied per width. It is declared here rather than
in `Basics` for a blunter reason -- `and`, `or` and `xor` are `Basics`'s names
for the `Bool` operations, and one module cannot hold two values of one name.

**A shift count is an `Int`, whatever the type being shifted is.** A count is
not a quantity of the same kind as the value: shifting an `Int64` by an `Int64`
would make every call site convert a number that cannot exceed 64.

**A count outside the width saturates**: it is clamped to `[0, width]`, so

`shiftLeftBy 32` is `0` rather than JavaScript's identity, and `shiftLeftBy -1`
is the identity rather than a shift by 31. That is the limit of the shift as the
count grows, which is the only rule that needs no per-target quirk memorized --
JavaScript masks the count to five bits, C leaves a count at or past the width
undefined, and the BEAM grows a bignum.

| count | `shiftLeftBy` | `shiftRightZfBy` | `shiftRightBy` |
|---|---|---|---|
| `< 0` | identity | identity | identity |
| `0 .. width-1` | ordinary | ordinary | ordinary |
| `>= width` | `0` | `0` | `0` if non-negative, `-1` if negative |

    and 12 10 == 8

    or 12 10 == 14

    xor 12 10 == 6

    complement 0 == 0 - 1

    shiftLeftBy 1 5 == 10

    shiftRightBy 1 -32 == 0 - 16

    shiftRightZfBy 1 -32 == 2147483632

    popCount 255 == 8

    popCount -1 == 32

**`popCount` counts the one bits of the value's pattern at its width**, so a
negative value counts its two's complement ones: `-1` is 32 at `Int`, 8 at
`Int8` and 64 at `Int64`. The answer is an `Int` at every type, from 0 to the
width.

- instance: Bits Int (Bitwise operations on the 32-bit two's-complement pattern, with shift counts
as [`Bits`](#Bits) gives them.)
- instance: Bits Int16 (Bitwise operations on the 16-bit two's-complement pattern, with shift counts
as [`Bits`](#Bits) gives them.)
- instance: Bits Int64 (Bitwise operations on the 64-bit two's-complement pattern, with shift counts
as [`Bits`](#Bits) gives them.)
- instance: Bits Int8 (Bitwise operations on the 8-bit two's-complement pattern, with shift counts
as [`Bits`](#Bits) gives them.)
- instance: Bits UInt16 (Bitwise operations on the 16-bit pattern. At an unsigned type `shiftRightBy`
and `shiftRightZfBy` both fill with zeros.)
- instance: Bits UInt32 (Bitwise operations on the 32-bit pattern. At an unsigned type `shiftRightBy`
and `shiftRightZfBy` both fill with zeros.)
- instance: Bits UInt64 (Bitwise operations on the 64-bit pattern. At an unsigned type `shiftRightBy`
and `shiftRightZfBy` both fill with zeros.)
- instance: Bits UInt8 (Bitwise operations on the 8-bit pattern. At an unsigned type `shiftRightBy`
and `shiftRightZfBy` both fill with zeros.)

```geng
countLeadingZeros : Int -> Int
```

Count the number of leading zero bits in an integer.

    countLeadingZeros 0 == 32
    countLeadingZeros 1 == 31
    countLeadingZeros 0xFFFF == 16

It costs O(1): one instruction natively, `Math.clz32` on JavaScript, and on the
BEAM a loop of at most 32 shifts.
