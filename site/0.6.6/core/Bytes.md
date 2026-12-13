## Bytes  (core 7.4.2)

Builds for every target.

Functions for working with sequences of bytes.

## Costs

A `Bytes` is a `DataView` over a range of an `ArrayBuffer` on JavaScript, a
length and a pointer into a block natively, the same struct as a `String`,
which is UTF-8 there, and a binary on the BEAM, where a `String` is UTF-8 too.
A slice is a view on every target and keeps all of what it was cut from alive.
Reading a byte is O(1) everywhere, and two `Bytes` compare in O(n), byte by
byte. Each cost is per call, n being the length in bytes.

```geng
type Bytes
```

A sequence of bytes.

A byte is a chunk of eight bits. For example, the letter `j` is usually
represented as the byte `01101010`, and the letter `k` is `01101011`.

Seeing each byte as a stream of zeros and ones can be quite confusing though,
so it is common to use hexidecimal numbers instead:

```
| Binary | Hex |
+--------+-----+
|  0000  |  0  |
|  0001  |  1  |
|  0010  |  2  |
|  0011  |  3  |     j = 01101010
|  0100  |  4  |         \__/\__/
|  0101  |  5  |           |   |
|  0110  |  6  |           6   A
|  0111  |  7  |
|  1000  |  8  |     k = 01101011
|  1001  |  9  |         \__/\__/
|  1010  |  A  |           |   |
|  1011  |  B  |           6   B
|  1100  |  C  |
|  1101  |  D  |
|  1110  |  E  |
|  1111  |  F  |
```

So `j` is `6A` and `k` is `6B` in hexidecimal. This more compact representation
is great when you have a sequence of bytes. You can see this even in a short
string like `"jazz"`:

```
binary                                 hexidecimal
01101010 01100001 01111010 01111010 => 6A 61 7A 7A
```

Anyway, the point is that `Bytes` is a sequence of bytes!

- instance: Eq Bytes (Equal when the two hold the same bytes in the same order, whether or not
they share storage.)
- instance: Inspect Bytes (`Bytes [106, 97, 122, 122]`: the bytes in order, as decimal numbers.)

```geng
empty : Bytes
```

The sequence with exactly 0 bytes.

It costs O(1).

```geng
isEmpty : Bytes -> Bool
```

Check if the given byte sequence has 0 bytes in it.

It costs O(1).

- refinement: argument 1 is `bytes`
- refinement: the result `empty`: empty == (Bytes.length bytes == 0)

```geng
length : Bytes -> Int
```

Get the length of a sequence of bytes.

So if a sequence has four-hundred bytes, then `length bytes` would give back
`400`. That may be 400 unsigned 8-bit integers, 100 signed 32-bit integers, or
even a UTF-8 string. The content does not matter. This is just figuring out
how many bytes there are!

It costs O(1).

## Endianness

```geng
type Endianness
    = LE
    | BE
```

Different computers store integers and floats slightly differently in
memory. Say we have the integer `0x1A2B3C4D` in our program. It needs four
bytes (32 bits) in memory. It may seem reasonable to lay them out in order:

```
   Big-Endian (BE)      (Obvious Order)
+----+----+----+----+
| 1A | 2B | 3C | 4D |
+----+----+----+----+
```

But some people thought it would be better to store the bytes in the opposite
order:

```
  Little-Endian (LE)    (Shuffled Order)
+----+----+----+----+
| 4D | 3C | 2B | 1A |
+----+----+----+----+
```

Notice that **the _bytes_ are shuffled, not the bits.** It is like if you cut a
photo into four strips and shuffled the strips. It is not a mirror image.
The theory seems to be that an 8-bit `0x1A` and a 32-bit `0x0000001A` both have
`1A` as the first byte in this scheme. Maybe this was helpful when processors
handled one byte at a time.

**Most processors use little-endian (LE) layout.** This seems to be because
Intel did it this way, and other chip manufactures followed their convention.
**Most network protocols use big-endian (BE) layout.** I suspect this is
because if you are trying to debug a network protocol, it is nice if your
integers are not all shuffled.

**Note:** Endianness is relevant for integers and floats, but not strings.
UTF-8 specifies the order of bytes explicitly.

**Note:** The terms little-endian and big-endian are a reference to an egg joke
in Gulliver's Travels. They first appeared in 1980 in [this essay][essay], and
you can decide for yourself if they stood the test of time. I personally find
these terms quite unhelpful, so I say “Obvious Order” and “Shuffled Order” in
my head. I remember which is more common by asking myself, “if things were
obvious, would I have to ask this question?”

[essay]: http://www.ietf.org/rfc/ien/ien137.txt

- implicit instances: Eq Endianness, Ord Endianness, Inspect Endianness

```geng
getHostEndianness : Task x Endianness
```

Is this program running on a big-endian or little-endian machine?

It costs O(1).

## Strings

```geng
fromString : String -> Bytes
```

Convert a `String` to a `Bytes`. The resulting bytes will be in the
UTF-8 encoding.

Some characters take one byte, while others can take up to four. Read more
about [UTF-8](https://en.wikipedia.org/wiki/UTF-8) to learn the details!

It costs O(n) on JavaScript, where it encodes the string as UTF-8, and O(1)
natively and on the BEAM, where a string is UTF-8 bytes already, but for a
string grown at the front on the BEAM, which it joins first, O(n).

```geng
fromCodePoints : Array Int -> Result Int Bytes
```

The UTF-8 encoding of an array of code points, or the index of the first
that is not a Unicode scalar value, which [`Char.fromCode`](Char#fromCode)
refuses too: one below 0 or past `0x10FFFF`, or a surrogate, `0xD800 ..
0xDFFF`.

    fromCodePoints [ 0x48, 0xE9, 0x1F603 ] == Ok (fromString "Hé😃")

    fromCodePoints [ 0x48, 0xD800, -1 ] == Err 1

It costs O(n), two passes over the array, and makes no `Char` or `String` on
the way. `Bytes` longer than 2^31 − 1 end the program with a message naming
the limit, as [`flatten`](#flatten)'s do.

```geng
fromUInt8s : Array UInt8 -> Bytes
```

Bytes holding the given bytes, in order.

    fromUInt8s [ UInt8.fromInt 0x68, UInt8.fromInt 0x69 ] == fromString "hi"

With [`Array.Builder`](Array-Builder) it makes `Bytes` a piece at a time: push
each byte onto a `Builder UInt8`, which grows in place, then make the `Bytes`
once from its array.

It costs O(n), one copy.

```geng
toString : Bytes -> Maybe String
```

Convert UTF-8 encoded `Bytes` to `String`. If the byte sequence isn't
valid UTF-8, `Nothing` will be returned.

It costs O(n), checking that the bytes are UTF-8, and on JavaScript decoding
them as well.

```geng
toStringLossy : Bytes -> String
```

Convert `Bytes` to `String`, with U+FFFD in place of what is not UTF-8:
one for each maximal subpart, Unicode's recommended practice (§3.9, "U+FFFD
Substitution of Maximal Subparts"), and what WHATWG's decoder, and so
JavaScript's `TextDecoder`, does. A lead byte and the continuation bytes that
could still have been one character are one U+FFFD, so the bytes `E2 82`, the
start of `€`, are one, and `ED A0 80`, which would be a surrogate, are three.

This is for showing bytes that ought to be text, such as a file name or a
program's argument, which the operating system does not promise is UTF-8. Two
different `Bytes` can give the same `String`, so keep the bytes when they are
to be handed back.

    toStringLossy (fromString "café") == "café"

Each replacement is three bytes where it stands for as few as one, so the
`String` can be longer than the `Bytes`. One longer than 2^31 − 1 bytes, which
no `String` can be, ends the program with a message naming the limit, as
running out of memory would; [`toStringLossyChecked`](#toStringLossyChecked)
answers `Nothing` instead.

It costs O(n).

```geng
toStringLossyChecked : Bytes -> Maybe String
```

[`toStringLossy`](#toStringLossy), or `Nothing` where the `String` would be
longer than 2^31 − 1 bytes. Well-formed UTF-8 is always `Just`.

    toStringLossyChecked (fromString "café") == Just "café"

```geng
toHexString : { padding : Bool } -> Bytes -> String
```

Convert any `Bytes` to a hex-encoded `String`, two lower-case digits a
byte. Setting `padding` to `True` puts a space between every byte, which is
easier for humans to read.

    toHexString { padding = False } (fromString "Hi") == "4869"

    toHexString { padding = True } (fromString "Hi") == "48 69"

A `String` longer than 2^31 − 1 bytes, which no `String` can be, is past
715,827,882 bytes with `padding` and 1,073,741,823 without. It ends the program
with a message naming the limit, as running out of memory would;
[`toHexStringChecked`](#toHexStringChecked) answers `Nothing` instead, and
[`toHexStringProven`](#toHexStringProven) is for `Bytes` the checker knows are short
enough.

It costs O(n).

```geng
toHexStringChecked : { padding : Bool } -> Bytes -> Maybe String
```

[`toHexString`](#toHexString), or `Nothing` where the `String` would be
longer than 2^31 − 1 bytes.

    toHexStringChecked { padding = True } (fromString "Hi") == Just "48 69"

```geng
toHexStringProven : { padding : Bool } -> Bytes -> String
```

[`toHexString`](#toHexString) for `Bytes` the refinement checker knows are
at most 715,827,882 long, which it proves at each call, so that it cannot reach
the limit: a call where it cannot is refused when the program is built.

    toHexStringProven { padding = True } (fromString "Hi") == "48 69"

- refinement: argument 2 `bytes`: Bytes.length bytes <= 715827882

## Combine

```geng
flatten : Array Bytes -> Bytes
```

Flatten all `Bytes` in an `Array` into a single `Bytes`.

A `Bytes` longer than 2^31 − 1, which no `Bytes` can be, ends the program with
a message naming the limit, as running out of memory would;
[`flattenChecked`](#flattenChecked) answers `Nothing` instead.

It costs O(n) in the total length, copying every piece, so `flatten [ acc,
piece ]` in a loop is quadratic; to append bytes a piece at a time, collect the
pieces in an array and flatten it once, or build a
[`Bytes.Encode.sequence`](Bytes-Encode#sequence) and encode it once.

```geng
flattenChecked : Array Bytes -> Maybe Bytes
```

[`flatten`](#flatten), or `Nothing` where the `Bytes` would be longer than
2^31 − 1.

## Reading

```geng
get : Int -> Bytes -> Maybe UInt8
```

The byte at an index, or `Nothing` outside the bytes, a negative index
included.

    get 0 (fromString "abc") == Just 97
    get 3 (fromString "abc") == Nothing
    get -1 (fromString "abc") == Nothing

Unlike [`Array.get`](Array#get), a negative index does not count from the end:
that rule takes `get` past what the native inliner opens, and a byte read in a
loop then allocates a `Just` a byte. [`slice`](#slice) keeps it.

It costs O(1).

- refinement: argument 1 is `index`
- refinement: argument 2 is `bytes`
- refinement: the result `r`: Maybe.isJust r == (0 <= index && index < Bytes.length bytes)

```geng
getProven : Int -> Bytes -> UInt8
```

The byte at an index that is inside the bytes.

    getProven 0 (fromString "abc") == 97

The index is refined: a program is built only when every call is shown to give
an index from 0 up to the length of the bytes, and one where that cannot be
shown is refused, with the reason. Use it where a test the program makes
anyway keeps the index in range, as `i < Bytes.length bytes` does in a loop
that counts up from 0; elsewhere [`get`](#get) answers `Nothing`.

It costs O(1), with no test of the index.

- refinement: argument 1 `index`: 0 <= index && index < Bytes.length bytes
- refinement: argument 2 is `bytes`

```geng
slice : Int -> Int -> Bytes -> Bytes
```

The bytes from `start` up to, but not including, `end`, by
[`Array.slice`](Array#slice)'s rule: a negative index counts from the end,
each is clamped to the bytes, and an impossible slice is empty. A slice shares
its bytes with what it was cut from, so it copies nothing.

    slice 1 3 (fromString "abcd") == fromString "bc"
    slice 0 -1 (fromString "abcd") == fromString "abc"

It costs O(1), a view that keeps all of the bytes it was cut from alive.

```geng
spanWithin : Int -> Int -> Int -> Int -> Bytes -> Int
```

The first index from `from`, below `stop`, whose byte is outside `lo` to
`hi`, both included: how far a run of bytes in a range goes, as a scanner asks
of a run of digits, of letters, or of a string's plain bytes. It is `from`
when there is nothing to look at, `from` at `stop` or past it or past the
end. A `from` below 0 starts at 0, and a `stop` past the end stops there, as
[`slice`](#slice)'s ends are clamped.

    spanWithin 0x30 0x39 0 10 (fromString "2026-11-09") == 4
    spanWithin 0x30 0x39 4 10 (fromString "2026-11-09") == 4

It costs O(n) for the n bytes it reads. Natively it compares 16 bytes at a
time where the machine can.

- refinement: argument 3 is `from`
- refinement: argument 4 is `stop`
- refinement: argument 5 is `bytes`
- refinement: the result `r`: from <= r && (r == from || (r <= stop && r <= Bytes.length bytes))
