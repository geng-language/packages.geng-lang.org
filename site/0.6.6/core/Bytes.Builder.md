## Bytes.Builder  (core 7.4.2)

Builds for every target.

`Bytes` built a byte at a time, in place.

A `Builder` is a buffer of bytes and the count of them written, over the
transient `Bytes.Encode` writes into, which `core` keeps to itself.
It is opaque, as an `Array.Builder` is: only this module makes one, so its
count is always the bytes written.
A builder is used at most once, as an `Array.Builder` is: each call
gives it up and answers the builder to use next, and the compiler refuses
a program that uses one again.

## Costs

[`pushLast`](#pushLast) writes a byte in place, O(1); when the buffer is
full it is copied into one twice its size, so O(1) amortized.
[`pushCodePoint`](#pushCodePoint) writes a code point's UTF-8, one to four
bytes, with one test for room. A builder that would pass 2^31 − 1 bytes
ends the program with a message naming the limit, as `Bytes.flatten` does.
[`append`](#append) copies a `Bytes` in one call, O(m) for its m bytes.
[`toBytes`](#toBytes) answers the bytes written without copying them: they
are a slice of the buffer, which stays alive while they do, so up to half
of it is room never written. The same on every target, each cost per call.

```geng
type Builder
```

`Bytes` under construction.

```geng
empty : Int -> Builder
```

A builder of no bytes, with room for `n` before it first grows. A hint
below 16 is taken as 16.

```geng
pushLast : Int -> Builder -> Builder
```

The low eight bits of `byte` written after the rest.

- refinement: argument 2 is `b`
- ownership: takes `b`

```geng
pushCodePoint : Int -> Builder -> Builder
```

A code point written after the rest as UTF-8: one byte below 0x80, two
below 0x800, three below 0x10000, else four. One above 0x10FFFF, or a
surrogate, is written as U+FFFD, as `Bytes.fromString` would have it.

- refinement: argument 2 is `b`
- ownership: takes `b`

```geng
append : Bytes -> Builder -> Builder
```

The bytes of `bytes` written after the rest.

- refinement: argument 2 is `b`
- ownership: takes `b`

```geng
length : Builder -> Int
```

How many bytes are written.

```geng
toBytes : Builder -> Bytes
```

The bytes written.

- refinement: argument 1 is `b`
- ownership: takes `b`
