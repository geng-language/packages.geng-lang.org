## Array.Builder  (core 7.4.2)

Builds for every target.

The functions in this module allow you to build an `Array` more efficiently.
Unless you have a performance problem, it's recommended to stick with the functions
in the `Array` module.

## Costs

On JavaScript and natively a builder is a mutable buffer with the count of its
elements, written in place. A builder is used at most once: a call that
writes it gives it up, and the compiler refuses a program that uses it again,
so each call is given the builder the call
before answered and nothing can see what a write replaced. Where two are
wanted, [`copy`](#copy) makes a second with a buffer of its own. Natively a
buffer of pointers of at most 1 MiB is copied once after each minor collection
the builder has lived through, so that the collector does not remember every
element written into it; that is O(1) amortized. On the BEAM a builder is the same persistent 32-way
tree an `Array` becomes, where a push, `set` or `get` costs O(log₃₂ n), at most
about five steps, however the builder is used, and `toArray` builds a tuple.
Each cost is per call, n being the builder's length.

[`append`](#append), [`setMany`](#setMany), [`fill`](#fill) and
[`copyWithin`](#copyWithin) write a run of m elements in one call: on
JavaScript and natively one builder and O(m), where
a loop of `pushLast` or `set` is m calls.

[`update`](#update) and [`swap`](#swap) take an element out of a builder
while it is written, and [`moveWithin`](#moveWithin) moves elements and says
what is left where they were. They are for a
builder of builders, or of other values written in place: written with them,
an element has one owner while it is out, where one taken out with `get` and
put back with `set` has two, the builder still holding it, which the compiler
refuses. Each costs what the `get` and `set` it is made of cost.
[`rotate`](#rotate) turns a run of elements in one call, so that each is in
one place afterwards with nothing left behind: a region of a builder of rows
scrolled.

[`slice`](#slice) and [`copy`](#copy) only look at the builder they are
given, and copy what they answer out of it, O(n): a copy that leaves the
builder where it is, for a builder of builders, where [`toArray`](#toArray)
would take it.
[`appendSlice`](#appendSlice) copies a run of one builder onto another in
one call, with no array between them: a row of a builder of rows read out
onto a page.

```geng
type alias Builder a =
    Transient a
```

An `Array` under construction.

```geng
empty : Int -> Builder a
```

Creates a [Builder](#Builder) without any elements.

The `Int` argument lets you specify the amount of elements you expect
to end up in the final `Array`. It is a hint: a `Builder` grows past it as
it needs to, and a hint above 65,536 is taken as 65,536.

It costs O(1): the hint is taken as at most 65,536.

- refinement: the result `r`: Array.Builder.length r == 0

```geng
repeat : Int -> a -> Builder a
```

Creates a [Builder](#Builder) of `n` copies of a value, as
[`Array.repeat`](Array#repeat) makes an array of them.

    repeat 3 0
        |> set 1 7
        |> toArray
        == [ 0, 7, 0 ]

It costs O(n), written in one call, and its first write costs O(1): where
`fromArray (Array.repeat n x)` makes the array and then copies it at the
first write, this makes the builder alone. A negative `n` is an empty
builder.

- refinement: argument 1 is `n`
- refinement: the result `r`: (n <= 0 && Array.Builder.length r == 0) || (0 < n && Array.Builder.length r == n)
- ownership: takes `value`
- ownership: may keep a value of type a twice

```geng
fromArray : Array a -> Builder a
```

Creates a [Builder](#Builder) based on an existing `Array`.

It costs O(n) once: on JavaScript and natively the builder's first write copies
the array, and on the BEAM a tuple is made a tree at once, where an array that
is a tree already costs O(1).

- refinement: argument 1 is `array`
- refinement: the result `r`: Array.Builder.length r == Array.length array
- ownership: takes `array`

```geng
pushLast : a -> Builder a -> Builder a
```

Add a single element to a [Builder](#Builder).

It costs O(1) amortized on JavaScript and natively, and O(log n) on the BEAM.

- refinement: argument 2 is `builder`
- refinement: the result `r`: Array.Builder.length r == Array.Builder.length builder + 1
- ownership: takes `value`
- ownership: takes `builder`

```geng
append : Array a -> Builder a -> Builder a
```

Adds the elements of an `Array` to the end of a [Builder](#Builder).

It costs O(m) for an array of m elements, copied in at once on JavaScript and
natively, and pushed one by one on the BEAM, O(m log n).

- refinement: argument 1 is `array`
- refinement: argument 2 is `builder`
- refinement: the result `r`: Array.Builder.length r == Array.Builder.length builder + Array.length array
- ownership: takes `array`
- ownership: takes `builder`

```geng
appendSlice : Int -> Int -> Builder a -> Builder a -> Builder a
```

Adds the elements of one [Builder](#Builder), from the first index up to,
but not including, the second, to the end of another. The indexes count back
from the end when negative and stop at the ends, as [`slice`](#slice)'s do,
and the first builder is left as it was.

    let
        row =
            fromArray [ 1, 2, 3, 4 ]
    in
    empty 4
        |> appendSlice 1 3 row
        |> appendSlice -1 4 row
        |> toArray
        == [ 2, 3, 4 ]

It is `append (slice from to source)` with no array made between them: how a
row of a builder of rows is read out onto another builder, the row staying
where it is. Like [`slice`](#slice), it copies the elements it reads, so it is
not given a builder of builders.

It costs O(m) for m elements, copied in at once on JavaScript and natively,
and pushed one by one on the BEAM, O(m log n).

- refinement: argument 4 is `builder`
- ownership: takes `builder`
- ownership: may keep a value of type a twice

```geng
set : Int -> a -> Builder a -> Builder a
```

Replace the element at the given index, or leave the builder as it is if
the index is out of bounds. A negative index counts back from the end, as in
[`Array.set`](Array#set).

    empty 3
        |> pushLast 1
        |> pushLast 2
        |> set 0 9
        |> toArray
        == [ 9, 2 ]

It costs O(1) amortized on JavaScript and natively, and O(log n) on the BEAM,
so a loop of builder sets is linear on every target where a loop of
[`Array.set`](Array#set) copies the array at each step on JavaScript and
natively.

- refinement: argument 3 is `builder`
- refinement: the result `r`: Array.Builder.length r == Array.Builder.length builder
- ownership: takes `value`
- ownership: takes `builder`

```geng
get : Int -> Builder a -> Maybe a
```

The element at the given index, or `Nothing` if the index is out of
bounds. A negative index counts back from the end, as in
[`Array.get`](Array#get).

It costs O(1) on JavaScript and natively, and O(log n) on the BEAM. It is
inlined, so a caller that matches the answer takes its branch with no `Just`
built.

For an index of 0 or more it promises that the answer is a `Just` exactly
when the index is inside the builder, so that a read the program keeps in
range has a `Nothing` the compiler shows never runs.

- refinement: argument 1 is `index`
- refinement: argument 2 is `builder`
- refinement: the result `r`: index < 0 || Maybe.isJust r == (index < Array.Builder.length builder)
- ownership: answers a borrow of `builder`

```geng
getProven : Int -> Builder a -> a
```

Get the element at the given index, an index the compiler has proved is
inside the builder, as [`Array.getProven`](Array#getProven) does for an
array. Use it where a test
the program makes anyway keeps the index in range; elsewhere [`get`](#get)
answers `Nothing` outside the builder. A negative index is not counted from
the end, as it is by `get`.

It costs O(1), and O(log n) on the BEAM, with no test of the index.

- refinement: argument 1 `i`: 0 <= i && i < Array.Builder.length builder
- refinement: argument 2 is `builder`
- ownership: answers a borrow of `builder`

```geng
length : Builder a -> Int
```

The number of elements in a [Builder](#Builder).

It costs O(1).

```geng
update : Int -> (a -> a) -> Builder a -> Builder a
```

Replace the element at the given index with what the function makes of
it, or leave the builder as it is, without calling the function, if the index
is out of bounds. A negative index counts back from the end, as in
[`set`](#set).

    fromArray [ 1, 2, 3 ]
        |> update 1 (\n -> n * 10)
        |> toArray
        == [ 1, 20, 3 ]

The builder gives the element up while the function runs, so a builder of
row builders writes a row as

    update y (set x cell) screen

where `set x cell (get y screen)` and a `set` back would leave the row in
the screen while it is written.

It costs a [`get`](#get) and a [`set`](#set), and what the function costs.

- refinement: argument 3 is `builder`
- refinement: the result `r`: Array.Builder.length r == Array.Builder.length builder
- ownership: takes `builder`

```geng
swap : Int -> a -> Builder a -> { old : Maybe a, builder : Builder a }
```

Put a value at the given index and answer the element that was there,
with the builder; out of bounds, `old` is `Nothing` and the builder is as it
was. A negative index counts back from the end, as in [`set`](#set).

    swap 0 0 (fromArray [ 7, 8 ])
        |> (\{ old, builder } -> { old = old, array = toArray builder })
        == { old = Just 7, array = [ 0, 8 ] }

It is [`update`](#update) for a write that answers more than the element:
take the element out, leaving a placeholder, write it, and `set` it back.

It costs a [`get`](#get) and a [`set`](#set).

For an index of 0 or more it promises, as `get` does, that `old` is a `Just`
exactly when the index is inside the builder.

- refinement: argument 1 is `index`
- refinement: argument 3 is `builder`
- refinement: the result `r`: Array.Builder.length r.builder == Array.Builder.length builder && (index < 0 || Maybe.isJust r.old == (index < Array.Builder.length builder))
- ownership: takes `value`
- ownership: takes `builder`

```geng
setMany : Int -> Array a -> Builder a -> Builder a
```

Replace the elements from the given index on with an array's, as
[`Array.setMany`](Array#setMany) does: a negative index counts back from the
end, and elements that go past the end make the builder longer. Its result
refinement says the rest: values written from an index that is not
negative, all inside the builder, leave its length as it was.

    fromArray [ 1, 2, 3, 4 ]
        |> setMany 1 [ 0, 0 ]
        |> toArray
        == [ 1, 0, 0, 4 ]

    fromArray [ 1, 2, 3, 4 ]
        |> setMany 3 [ 8, 9 ]
        |> toArray
        == [ 1, 2, 3, 8, 9 ]

It costs O(m) for an array of m elements on JavaScript and natively, and
O(m log n) on the BEAM.

- refinement: argument 1 is `index`
- refinement: argument 2 is `values`
- refinement: argument 3 is `builder`
- refinement: the result `r`: index < 0 || Array.Builder.length builder < index + Array.length values || Array.Builder.length r == Array.Builder.length builder
- ownership: takes `values`
- ownership: takes `builder`

```geng
fill : Int -> Int -> a -> Builder a -> Builder a
```

Write a value into the elements from the first index up to, but not
including, the second, which count back from the end when negative and stop
at the ends, as [`Array.slice`](Array#slice)'s do. The builder's length does
not change.

    fromArray [ 1, 2, 3, 4 ]
        |> fill 1 3 0
        |> toArray
        == [ 1, 0, 0, 4 ]

It costs O(m) for m elements written, on the terms [`setMany`](#setMany) has.

- refinement: argument 4 is `builder`
- refinement: the result `r`: Array.Builder.length r == Array.Builder.length builder
- ownership: takes `value`
- ownership: takes `builder`
- ownership: may keep a value of type a twice

```geng
copyWithin : Int -> Int -> Int -> Builder a -> Builder a
```

Copy the elements from the second index up to, but not including, the
third, to start at the first, as JavaScript's
[`copyWithin`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/copyWithin)
does: each index counts back from the end when negative and stops at the
ends, as many are copied as fit before the end, and where the two runs
overlap, the elements are read before they are written. The builder's length
does not change.

    fromArray [ 1, 2, 3, 4, 5 ]
        |> copyWithin 0 3 5
        |> toArray
        == [ 4, 5, 3, 4, 5 ]

    fromArray [ 1, 2, 3, 4, 5 ]
        |> copyWithin 1 0 4
        |> toArray
        == [ 1, 1, 2, 3, 4 ]

It costs O(m) for m elements copied, on the terms [`setMany`](#setMany) has.

- refinement: argument 4 is `builder`
- refinement: the result `r`: Array.Builder.length r == Array.Builder.length builder
- ownership: takes `builder`
- ownership: may keep a value of type a twice

```geng
moveWithin : Int -> Int -> Int -> a -> Builder a -> Builder a
```

[`copyWithin`](#copyWithin), with the elements it copied from that it
did not also copy over set to the given value, so that each element moved is
in one place afterwards.

    fromArray [ 1, 2, 3, 4, 5 ]
        |> moveWithin 0 3 5 0
        |> toArray
        == [ 4, 5, 3, 0, 0 ]

    fromArray [ 1, 2, 3, 4, 5 ]
        |> moveWithin 1 0 4 0
        |> toArray
        == [ 0, 1, 2, 3, 4 ]

It costs a [`copyWithin`](#copyWithin) and a [`fill`](#fill) of what was
left.

- refinement: argument 5 is `builder`
- refinement: the result `r`: Array.Builder.length r == Array.Builder.length builder
- ownership: takes `vacated`
- ownership: takes `builder`
- ownership: may keep a value of type a twice

```geng
rotate : Int -> Int -> Int -> Builder a -> Builder a
```

Turn the elements from the first index up to, but not including, the
second, by the given number of places toward the start: those that pass the
start come back in at the end, so each element is in one place afterwards
and nothing is copied over. A negative number turns them toward the end. The
indexes count back from the end when negative and stop at the ends, as
[`slice`](#slice)'s do, and the builder's length does not change.

    fromArray [ 1, 2, 3, 4, 5 ]
        |> rotate 1 4 1
        |> toArray
        == [ 1, 3, 4, 2, 5 ]

    fromArray [ 1, 2, 3, 4, 5 ]
        |> rotate 0 5 -2
        |> toArray
        == [ 4, 5, 1, 2, 3 ]

It is how a region of a builder of rows scrolls, the row that leaves at one
end being the one that comes in at the other, where
[`moveWithin`](#moveWithin) would need a value to leave behind. It costs O(m)
for m elements turned on JavaScript and natively, with no allocation
natively, and O(m log n) on the BEAM.

- refinement: argument 4 is `builder`
- refinement: the result `r`: Array.Builder.length r == Array.Builder.length builder
- ownership: takes `builder`

```geng
slice : Int -> Int -> Builder a -> Array a
```

A fresh array of the elements from the first index up to, but not
including, the second, which count back from the end when negative and stop
at the ends, as [`Array.slice`](Array#slice)'s do. The builder is left as it
was.

    fromArray [ 1, 2, 3, 4, 5 ]
        |> slice 1 -1
        == [ 2, 3, 4 ]

Where [`toArray`](#toArray) hands over the builder's buffer, `slice` copies,
so it is how an array is read out of a builder that stays where it is, such as
a row of a builder of rows.

It costs O(m) for m elements copied on JavaScript and natively, and O(m log n)
on the BEAM.

- ownership: may keep a value of type a twice

```geng
copy : Builder a -> Builder a
```

A second builder with the same elements and a buffer of its own, so that
the two are written apart. The builder is left as it was.

    let
        start =
            fromArray [ 1, 2 ]
    in
    { a = toArray (pushLast 3 (copy start)), b = toArray (pushLast 4 start) }
        == { a = [ 1, 2, 3 ], b = [ 1, 2, 4 ] }

It costs O(n) on JavaScript and natively, two copies made by the platform,
the second at the copy's first write, and O(n log n) on the BEAM.

It promises the copy is as long as the builder.

- refinement: argument 1 is `builder`
- refinement: the result `r`: Array.Builder.length r == Array.Builder.length builder
- ownership: may keep a value of type a twice

```geng
toArray : Builder a -> Array a
```

Converts a [Builder](#Builder) to an `Array`.

It costs O(1) on JavaScript and natively, handing over the builder's buffer,
and O(n) on the BEAM, where it builds a tuple; so a loop that calls `toArray` at every step is
quadratic on every target, and should read the builder with [`get`](#get) and
[`length`](#length) instead.

- refinement: argument 1 is `builder`
- refinement: the result `r`: Array.length r == Array.Builder.length builder
- ownership: takes `builder`

## Builders of bytes and words

[`pushUtf8`](#pushUtf8) writes a code point as UTF-8 onto a builder of
bytes, and [`spanMasked`](#spanMasked) and [`appendNarrowed`](#appendNarrowed)
read a run of a builder of `Int64` words: how far its words agree in some
bits, and their low bytes copied onto a builder of bytes. Each is one call
where a loop was a call a byte or a word.

```geng
pushUtf8 : Int -> Builder UInt8 -> Builder UInt8
```

The UTF-8 encoding of a code point pushed onto a builder of bytes: one
byte below 0x80, two below 0x800, three below 0x10000 and four up to
0x10FFFF. A value that is not a Unicode scalar value, below 0, a surrogate
(0xD800 to 0xDFFF) or past 0x10FFFF, is pushed as U+FFFD's three bytes, as a
decoder would have read it.

    pushUtf8 0xE9 (empty 2) |> toArray == [ 0xC3, 0xA9 ]

It costs one write of one to four bytes, where four `pushLast`s are four.

- refinement: argument 2 is `builder`
- refinement: the result `r`: Array.Builder.length builder + 1 <= Array.Builder.length r && Array.Builder.length r <= Array.Builder.length builder + 4
- ownership: takes `builder`

```geng
spanMasked : Int64 -> Int64 -> Int -> Int -> Builder Int64 -> Int
```

The first index from `from`, below `stop`, whose word `x` has
`Bitwise.and mask x /= want`: how far a run of words that agree in the bits
of `mask` goes, as a scanner asks of words carrying one tag, of flags all
clear, or of code points all below 0x80. It is `from` when there is nothing
to look at, `from` at `stop` or past it or past the end. A `from` below 0
starts at 0, and a `stop` past the end stops there, as `Bytes.spanWithin`'s
are.

    spanMasked 0xFF00 0x0100 0 4 (fromArray [ 0x0141, 0x0142, 0x0241, 0x0143 ]) == 2

It costs O(n) for the n words it reads, and reads the builder without
writing it.

- refinement: argument 3 is `from`
- refinement: argument 4 is `stop`
- refinement: argument 5 is `builder`
- refinement: the result `r`: from <= r && (r == from || (r <= stop && r <= Array.Builder.length builder))

```geng
appendNarrowed : Int -> Int -> Builder Int64 -> Builder UInt8 -> Builder UInt8
```

The low 8 bits of each word of `source` from `from` up to, but not
including, `stop`, pushed onto a builder of bytes, `source` left as it was:
[`appendSlice`](#appendSlice) from words to bytes, each word wrapped to its
low byte. A `from` below 0 starts at 0 and a `stop` past the end stops
there; an empty run pushes nothing.

    appendNarrowed 0 2 (fromArray [ 0x0141, 0x0142, 0x0143 ]) (empty 2) |> toArray == [ 0x41, 0x42 ]

With [`spanMasked`](#spanMasked) it packs a run of words whose high bits
are known into one byte each. It costs O(m) for the m words, in one write.

- refinement: argument 1 is `from`
- refinement: argument 2 is `stop`
- refinement: argument 3 is `source`
- refinement: argument 4 is `builder`
- refinement: the result `r`: Array.Builder.length builder <= Array.Builder.length r && (from < 0 || stop < from || Array.Builder.length source < stop || Array.Builder.length r == Array.Builder.length builder + (stop - from))
- ownership: takes `builder`
