## Inspect  (core 7.4.2)

Builds for every target.

Turning a value into a string a person can read.

`inspect` is `Debug.toString`'s replacement and differs from it in the two
ways that matter: it is available in packages and in optimized builds, and its
format is **fixed**, the same byte for byte on every backend. The format is
unstable across Geng versions and pinned within one.

## Costs

`inspect` builds its text with `++` and `String.join`, so it costs what
`String`'s appends cost. On JavaScript an append is O(1) and makes a rope;
natively and on the BEAM it writes in place into the room beside the latest
string grown from a buffer. A derived instance renders each constructor's
arguments and then asks [`arg`](#arg) whether each one needs parentheses, which
walks the argument's rendering by `String.popFirst` up to its first space
outside brackets and quotes. Costs are per call, n being the length of what is
written.

- `Inspect`: For `core`'s instances `inspect` costs O(n) in the length n of the
  rendering it writes, a `String`'s escaping each character, and a derived
  instance also walks each constructor argument's rendering up to its first
  space outside brackets and quotes ([`arg`](#arg)), so a value that nests
  constructors inside arrays or records d deep costs O(n·d).

```geng
class Inspect a where
    inspect : a -> String
    inspectAnnotation : Proxy a -> Maybe String
```

Types that can be rendered as a string.

Every transparent type derives this without asking, the way it derives `Eq` and
`Ord`. A **function** derives nothing, so `inspect` on one
is a compile error rather than the `<function>` stock Gren prints.

- instance: Inspect a => Inspect (Array a) (`[1, 2, 3]` and `[]`. An element is **not** parenthesized, because a
bracket already delimits it.

An array whose element type has a width is annotated once, at the
outermost array whose type has one, and everything inside it is bare --
`([[], [1, 2]] : Array (Array UInt8))`. The width is read from the element
**type** through `Proxy`, so an empty inner array is no obstacle. An empty
array on its own is `[]`, annotated or not: there is no number in it to
misread.)
- instance: Inspect a => Inspect (Transient a) (A builder is written as its elements are, as an array, after `Builder`:
`Builder [1, 2]`, `Builder ([1, 2] : Array UInt8)`. It is read through
`Array.Builder.slice`, so nothing is written in place; as every class
method, `inspect` takes its argument, so a builder still in use is
inspected through a copy.)
- instance: Inspect BigInt (The number in decimal, annotated with its type: `(42 : BigInt)`, which reads
back as the same value at the same width.)
- instance: Inspect Bool (`True` or `False`.)
- instance: Inspect Float (Bare, always a decimal point, and `nan` / `infinity` / `-infinity` for
the three that exist on every backend. `-0.0` renders with its sign even
though it compares equal to `0.0`.

`String.fromFloat` lays out the finite form — shortest round-trip digits,
always a decimal point, `1.0e21` past the thresholds — so what is left here is
the four values the two functions render **differently**, on purpose:
`fromFloat` writes what `String.toFloat` can read and this writes what
`inspect`'s format pins.)
- instance: Inspect Float32 (`(1.5 : Float32)`, over digits that are the shortest to round-trip **as a
single** -- `String.fromFloat32`'s, which is Ryu at 24 bits of mantissa.
Through the double's digits
`inspect (0.1 : Float32)` would be `(0.10000000149011612 : Float32)`: a true
statement about the value and the wrong string.

**The three non-finite spellings are not annotated.** `nan`, `infinity` and
`-infinity` are written the same at both widths, because an annotation is a
literal's type and these are not literals at any width -- every backend has the
same three values and no way to write one down.
`(-0.0 : Float32)` is annotated, because it is a literal and because that is
the value the annotation matters most for: a narrow zero and a wide one look
alike everywhere else.)
- instance: Inspect Int (The number in decimal, bare: `42`, `-7`.)
- instance: Inspect Int16 (The number in decimal, annotated with its type: `(42 : Int16)`, which reads
back as the same value at the same width.)
- instance: Inspect Int64 (`(42 : Int64)`, sign inside, which is the annotation
that would type the literal, so `inspect` at any of the sized widths produces
source that reads back as the same value at the same width.)
- instance: Inspect Int8 (The number in decimal, annotated with its type: `(42 : Int8)`, which reads
back as the same value at the same width.)
- instance: Inspect Order (`LT`, `EQ` or `GT`.)
- instance: Inspect UInt16 (The number in decimal, annotated with its type: `(42 : UInt16)`, which reads
back as the same value at the same width.)
- instance: Inspect UInt32 (The number in decimal, annotated with its type: `(42 : UInt32)`, which reads
back as the same value at the same width.)
- instance: Inspect UInt64 (The number in decimal, annotated with its type: `(42 : UInt64)`, which reads
back as the same value at the same width.)
- instance: Inspect UInt8 (The number in decimal, annotated with its type: `(42 : UInt8)`, which reads
back as the same value at the same width.)
- instance: Inspect Error (Written here rather than derived in `BigInt`, which `Inspect` imports for
the instance above: what `@derive(Inspect)` would write.)
- instance: Inspect Char (The character in single quotes, with `\\`, `\'`, `\n`, `\r`, `\t` escaped
and any other non-printable character as `\u{XXXX}`.)
- instance: Inspect a => Inspect (Maybe a) (`Nothing`, or `Just` and its value, in parentheses when it needs them.)
- instance: (Inspect error, Inspect value) => Inspect (Result error value) (`Ok` or `Err` and its value, in parentheses when it needs them.)
- instance: Inspect String (The text in double quotes, with `\\`, `\"`, `\n`, `\r`, `\t` escaped and
any other non-printable character as `\u{XXXX}`.)

## Writing an instance

An abstract type whose structure is private supplies its own instance rather
than deriving one, and these three are how it produces `inspect`'s shapes
without restating them.

```geng
ctor : String -> Array String -> String
```

A constructor and its rendered arguments: `ctor "Just" [ arg (inspect x) ]`.

    ctor "Nothing" [] == "Nothing"

    ctor "Just" [ "1" ] == "Just 1"

It costs O(n) in the length of what it writes.

```geng
record : Array { name : String, value : String } -> String
```

A record's fields, which `inspect` orders **alphabetically by name**: a
Geng record is structural, so declaration order is not a property of its type.

    record [ { name = "x", value = "1" } ] == "{ x = 1 }"

It costs O(n) in the length of what it writes.

```geng
arg : String -> String
```

One rendered value, ready to be a constructor's argument: parenthesized if
it is itself a constructor applied to something.

    arg "1" == "1"

    arg "Just 1" == "(Just 1)"

    arg "[1, 2]" == "[1, 2]"

A nested constructor is parenthesized — `Just (Just 1)` — and
`inspect : a -> String` gives an instance no way to be told it is in an
argument position. So the decision is made from the rendered string, which is
exact rather than approximate: `inspect`'s grammar is closed, and a **top-level
space** appears in exactly one of its shapes. A record's spaces are inside its
braces, an array's inside its brackets, and a string's or character's inside
its quotes, so tracking those three is the whole test.

It costs O(k), k being the characters of the rendering before its first space
outside brackets and quotes, so the whole rendering when there is none (a
record, an array, a string), plus O(n) to wrap it in parentheses when there is.

## Numbers with a width

A number of a type other than `Int` and `Float` is written as the annotation
that would type it, `(42 : Int64)`, and an array of them is annotated once,
`([1, 2] : Array UInt8)`. An instance for a type with no width answers
`none` from `inspectAnnotation`, and an array of it is written as its elements
are.

```geng
type Proxy a
```

A type, with no value: what `inspectAnnotation` is asked about.

The annotation an array gets is a fact about its element *type*, so it has to
be answerable with no element to ask. `[[], [1, 2]]` at `Array (Array UInt8)`
is annotated once, and its first element is an array with nothing in it.

```geng
none : Maybe String
```

What `inspectAnnotation` answers for a type with no width: every type but
the eight sized numeric types and an array of one.

It costs O(1).
