## Bytes.Owned  (core 0.1.0)

Builds for every target.

Bytes with one owner: made once from a builder, then only read, and given
back to the allocator where they are dropped.

A [`Bytes`](Bytes#Bytes) is shared: a slice is a view of what it was cut
from, and anything may keep one, so nothing can show that some bytes are no
longer needed until the collector looks. An `Owned` is affine, as a
[`Builder`](Array-Builder#Builder) is: it is held in one place, a function
that only reads it borrows it, and the compiler refuses a program that uses
it after handing it on. So where one is used for the last time, natively the
compiler gives its bytes back there, as it gives back a dropped builder's
buffer (`geng help memory`).

    import Array.Builder as Builder
    import Bytes.Owned as Owned exposing (Owned)
    import UInt8

    page : Owned
    page =
        Builder.empty 3
            |> Builder.pushLast (UInt8.fromInt 0x68)
            |> Builder.pushLast (UInt8.fromInt 0x69)
            |> Owned.fromBuilder

    Owned.length page == 2

Nothing takes a `Bytes` view out of one: [`toBytes`](#toBytes) copies,
natively, and the other reads answer a byte or a length, or copy a range onto
a builder ([`appendTo`](#appendTo)).

## Costs

An `Owned` is laid out as `Bytes` is: a `DataView` on JavaScript, a binary on
the BEAM, and natively a length and a pointer to a block of its own. Reading a
byte or the length is O(1) everywhere. On JavaScript and the BEAM a drop does
nothing and the collector frees it, as it frees `Bytes`.

```geng
type Owned
```

Bytes with one owner. Used at most once, as a builder is: a function that
only reads it borrows it.

- affine: each value of it is used once
- instance: Inspect Owned (Owned bytes are written as the `Bytes` they hold, after `Owned`:
`Owned (Bytes [104, 105])`.)

```geng
fromBuilder : Builder UInt8 -> Owned
```

The bytes a builder holds, in order, at their exact length.

The builder is taken, and natively its buffer goes back to the allocator at
once, so a page written a byte at a time and then made `Owned` holds its
bytes once.

It costs O(n), one copy.

- refinement: argument 1 is `builder`
- ownership: takes `builder`

```geng
length : Owned -> Int
```

The number of bytes.

It costs O(1).

```geng
get : Int -> Owned -> Maybe UInt8
```

The byte at an index, or `Nothing` if it is outside the bytes. A negative
index is outside them.

It costs O(1).

```geng
getProven : Int -> Owned -> UInt8
```

The byte at an index that is inside the bytes, which the compiler proves
of every call.

It costs O(1), with no test of the index.

- refinement: argument 1 `index`: 0 <= index && index < Bytes.Owned.length owned
- refinement: argument 2 is `owned`

```geng
appendTo : Int -> Int -> Owned -> Builder UInt8 -> Builder UInt8
```

The bytes from `from` up to, but not including, `to`, pushed onto the
builder, by [`Array.slice`](Array#slice)'s rule for the two indexes: a
negative one counts from the end, each is clamped to the bytes, and crossed
ones push nothing. The owned bytes are only read.

    appendTo 1 3 page builder

It is how a range of one owned value is copied into the next one written:
push onto a builder, then [`fromBuilder`](#fromBuilder).

It costs O(m) for m bytes, copied in at once on JavaScript and natively, and
pushed one by one on the BEAM, O(m log n).

- refinement: argument 4 is `builder`
- ownership: takes `builder`

```geng
takeFirst : Int -> Owned -> Owned
```

The first `n` bytes, which it takes: none when `n` is 0 or less, and all
of them when `n` is the length or more.

It costs O(1): natively the bytes stay where they are, and the block keeps
its length until it is given back.

- refinement: argument 2 is `owned`
- ownership: takes `owned`

```geng
toBytes : Owned -> Bytes
```

A `Bytes` of the same bytes, which may be kept anywhere.

It costs O(n) natively, a copy, since the owned bytes may be given back while
the `Bytes` lives. On JavaScript and the BEAM, where nothing gives them back,
it is the same value and costs O(1).
