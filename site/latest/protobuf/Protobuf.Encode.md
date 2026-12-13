## Protobuf.Encode  (protobuf 0.1.0)

Builds for every target.

Writing protobuf's binary format.

What this writes is canonical in the sense `canonical` in
[Protobuf.Decode](Protobuf.Decode) checks: fields in the order the
message lists them, which generated code makes ascending; varints in as few
bytes as they need; repeated numbers packed; and a field with implicit presence
left out when it holds its default. For a schema without maps that is what
every conforming writer produces, which is why the bytes of the canonical profile are
an ordinary proto3 writer's bytes.

```geng
type Encoder a
```

How to write a value of type `a`.

```geng
encode : Encoder a -> a -> Bytes
```

The bytes of a value. For a message, that is its fields with no length
prefix in front, which is what a file or a network frame holds.

- ownership: takes `value`

```geng
encodeChecked : Encoder a -> a -> Maybe Bytes
```

[`encode`](#encode), or `Nothing` where the bytes would be longer than
2^31 − 1, which no `Bytes` can be and where `encode` ends the program
(`Bytes.Encode.encodeChecked`). A nested
message's length is past it then too, so no wrapped length is ever written.

- ownership: takes `value`

## Values

An `Encoder a` knows how to write one value of type `a`, and what that type's
default is. The names are proto's, so a field declared `sint64` is written with
`sint64`.

```geng
int32 : Encoder Int
```

A varint of the value's 32 bits, sign-extended to 64: a negative `int32`
takes ten bytes, as proto3 requires, so that an `int64` reader sees the same
number.

```geng
int64 : Encoder Int64
```

(no comment)

```geng
uint32 : Encoder UInt32
```

(no comment)

```geng
uint64 : Encoder UInt64
```

(no comment)

```geng
sint32 : Encoder Int
```

ZigZag: `0, -1, 1, -2` are written as `0, 1, 2, 3`.

```geng
sint64 : Encoder Int64
```

(no comment)

```geng
fixed32 : Encoder UInt32
```

(no comment)

```geng
fixed64 : Encoder UInt64
```

(no comment)

```geng
sfixed32 : Encoder Int
```

(no comment)

```geng
sfixed64 : Encoder Int64
```

(no comment)

```geng
bool : Encoder Bool
```

(no comment)

```geng
double : Encoder Float
```

A `double`. Its default is `0.0` and not `-0.0`: the test is on the bits,
because Go's and Python's implementations both write an implicit-presence
`-0.0`, measured.

```geng
float : Encoder Float32
```

A `float`, which is a `Float32`, with `double`'s rule for its default.

```geng
string : Encoder String
```

UTF-8, which is the only encoding a proto3 `string` has.

```geng
bytes : Encoder Bytes
```

(no comment)

```geng
enum : (e -> Int) -> Encoder e
```

An enum, given its constructors' numbers. The default is the one numbered
`0`, which proto3 requires every enum to have.

- ownership: keeps `toNumber` after it returns
- ownership: may call `toNumber` more than once

## Messages

```geng
type Field
```

One field of a message, tag and all, or nothing.

```geng
message : (a -> Array Field) -> Encoder a
```

A message, as the fields it writes.

    encodePoint : Encoder Point
    encodePoint =
        message
            (\(Point p) ->
                [ field int32 1 p.x
                , field int32 2 p.y
                , unknown p.unknown_fields
                ]
            )

- ownership: keeps `fields` after it returns
- ownership: may call `fields` more than once

```geng
field : Encoder a -> Int -> a -> Field
```

A field with implicit presence: left out when it holds its type's default.

- ownership: takes `value`
- ownership: may keep a value of type a twice

```geng
optional : Encoder a -> Int -> Maybe a -> Field
```

A field with explicit presence -- an `optional` scalar, or a message -- which
is written whenever it is there, default or not.

- ownership: takes `maybe`

```geng
always : Encoder a -> Int -> a -> Field
```

A field written whatever it holds: a `oneof` member that is set.

- ownership: takes `value`

```geng
repeated : Encoder a -> Int -> Array a -> Field
```

A repeated field. Numbers, booleans and enums are packed into one
length-delimited field; strings, bytes and messages are one field each. An
empty array writes nothing.

- ownership: may keep a value of type a twice

```geng
dict : Encoder k -> Encoder v -> Int -> Dict k v -> Field
```

A `map` field: one entry per key, in the order of the keys, each a message
holding the key as field 1 and the value as field 2. Both are written even when
they are defaults, which is what Go and Python write, measured.

- ownership: takes `entries`

```geng
unknown : Array Field -> Field
```

The fields the schema did not name, written back after the ones it did.

```geng
none : Field
```

No field: what a `oneof` with no member set writes.
