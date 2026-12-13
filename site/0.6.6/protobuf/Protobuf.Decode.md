## Protobuf.Decode  (protobuf 0.1.0)

Builds for every target.

Reading protobuf's binary format.

`decode` is an ordinary proto3 reader. Fields may come in any order; the
last value of a singular field wins, and a message field seen twice is merged;
a repeated number is accepted packed or not; a field the schema does not name,
or a known number with the wrong wire type, is kept as an unknown field; an
enum number the schema does not name is kept too; and a varint in more bytes
than it needs is read for its value.

`canonical` is a canonical profile, checked on top of that reader.

Both say where and why they failed: an `Error` is the byte offset of what broke
a rule, and the `Protobuf.Rule.Rule` it broke.

```geng
type Decoder a
```

How to read a value of type `a`: a function of the bytes and the offset it
starts at (`Protobuf.Wire.Res`).

```geng
type alias Error =
    { offset : Int, rule : Rule }
```

Where a decode failed, and why. The offset is into the bytes given to
`decode` or `canonical`, at the thing that broke the rule (`Protobuf.Rule`).

```geng
decode : Decoder a -> Bytes -> Result Error a
```

Read a value from the whole of some bytes. For a message, the bytes are its
fields with no length prefix, as `Protobuf.Encode.encode` writes them.

- ownership: takes `decoder`
- ownership: may keep a value of type a twice

```geng
canonical : Decoder a -> Bytes -> Result Error a
```

The canonical profile: the value, if the bytes are exactly what
`Protobuf.Encode` writes for it, and the rule they break otherwise.

It refuses unknown fields and unrecognized enum numbers, and it checks each of
`Protobuf.Rule.Canonical`'s rules as it reads the field the rule is about: fields
out of order, a singular field twice, a varint longer than it needs or wider
than its type, a default written where it could be left out, repeated numbers
not packed or packed empty, two members of one `oneof`, and a map's keys out of
order or an entry incomplete.

The rules are the profile, read in one pass, rather than a comparison of the
input with its re-encoding: what `Protobuf.Encode` writes for a value is what
they allow, and tests hold the two to the same answer.

- ownership: takes `decoder`
- ownership: may keep a value of type a twice

## Values

The names are proto's, so a field declared `sint64` is read with `sint64`.
Each decoder also knows its type's default, which is what a field that is not
on the wire holds.

```geng
int32 : Decoder Int
```

The low 32 bits of the varint, so an `int32` written as ten bytes reads back
as the negative number it is.

```geng
int64 : Decoder Int64
```

(no comment)

```geng
uint32 : Decoder UInt32
```

(no comment)

```geng
uint64 : Decoder UInt64
```

(no comment)

```geng
sint32 : Decoder Int
```

(no comment)

```geng
sint64 : Decoder Int64
```

(no comment)

```geng
fixed32 : Decoder UInt32
```

(no comment)

```geng
fixed64 : Decoder UInt64
```

(no comment)

```geng
sfixed32 : Decoder Int
```

(no comment)

```geng
sfixed64 : Decoder Int64
```

(no comment)

```geng
bool : Decoder Bool
```

Any bit set is `True`, including one past the low 32.

```geng
double : Decoder Float
```

(no comment)

```geng
float : Decoder Float32
```

A `float` is a `Float32`, read through its bits.

```geng
string : Decoder String
```

Refuses bytes that are not UTF-8, which proto3 requires of a `string`.

```geng
bytes : Decoder Bytes
```

The bytes are a view onto the input rather than a copy.

```geng
enum : (Int -> Maybe e) -> (Int -> e) -> Decoder e
```

An enum: the constructor a number names, and the constructor that keeps a
number the schema does not name. The default is the constructor for `0`.

    decodeColor : Decoder Color
    decodeColor =
        enum colorFromNumber Color_Unrecognized

- ownership: keeps `known` after it returns
- ownership: may call `known` more than once
- ownership: keeps `unrecognized` after it returns
- ownership: may call `unrecognized` more than once

## Messages

```geng
type Field a
```

How one field folds into the message being read: the occurrence, the
bytes, the offset after its tag, and the message so far.

```geng
message : { default : a, field : Int -> Maybe (Field a), unknown : Field -> a -> a } -> Decoder a
```

A message: its default, the field each number names, and where to keep a
field the schema does not name.

    decodePoint : Decoder Point
    decodePoint =
        message
            { default = defaultPoint
            , field =
                \number ->
                    when number is
                        1 ->
                            Just (field int32 (\x (Point p) -> Point { p | x = x }))

                        2 ->
                            Just (field int32 (\y (Point p) -> Point { p | y = y }))

                        _ ->
                            Nothing
            , unknown = \u (Point p) -> Point { p | unknown_fields = Array.pushLast u p.unknown_fields }
            }

- ownership: takes `config`
- ownership: may keep a value of type a twice

```geng
field : Decoder v -> (v -> a -> a) -> Field a
```

A singular field with implicit presence, whose last value wins: a scalar, a
string, bytes, an enum. `canonical` refuses one holding its default.

- ownership: takes `decoder`
- ownership: keeps `set` after it returns
- ownership: may call `set` more than once
- ownership: may keep a value of type v twice

```geng
optional : Decoder v -> (v -> a -> a) -> Field a
```

A singular scalar with explicit presence, declared `optional`, whose last
value wins. `canonical` accepts one holding its default, since it is written.

- ownership: takes `decoder`
- ownership: keeps `set` after it returns
- ownership: may call `set` more than once
- ownership: may keep a value of type v twice

```geng
merge : Decoder v -> (a -> Maybe v) -> (v -> a -> a) -> Field a
```

A singular message field, or a `oneof` member that is a message. A second
occurrence is merged into the first, as proto3 requires: `current` is the value
already there, if there is one.

- ownership: takes `decoder`
- ownership: keeps `current` after it returns
- ownership: may call `current` more than once
- ownership: keeps `set` after it returns
- ownership: may call `set` more than once
- ownership: may keep a value of type v twice
- ownership: lends `current` its 1st argument to look at

```geng
oneof : Int -> Field a -> Field a
```

A member of a `oneof`: `field` or `merge` for the member, and which of the
message's `oneof`s it belongs to, counting from 0 in the order the `.proto`
declares them. A member is written whatever it holds, and `canonical` refuses a
second member of the same `oneof`.

    6 -> Just (oneof 0 (merge decodeShape currentChild setChild))
    7 -> Just (oneof 0 (field string setLabel))

```geng
repeated : Decoder v -> (a -> Array v) -> (Array v -> a -> a) -> Field a
```

A repeated field. A number, a boolean or an enum is accepted packed or one
at a time, and both may appear in one message.

- ownership: takes `decoder`
- ownership: keeps `get` after it returns
- ownership: may call `get` more than once
- ownership: keeps `set` after it returns
- ownership: may call `set` more than once
- ownership: may keep a value of type v twice
- ownership: may keep a value of type a twice

```geng
dict : Ord k => Decoder k -> Decoder v -> (a -> Dict k v) -> (Dict k v -> a -> a) -> Field a
```

A `map` field. Each entry is a message whose field 1 is the key and field 2
the value; either may be missing, and then it is its type's default. A key seen
again replaces the earlier entry. `canonical` wants both halves, and the keys
ascending.

- ownership: takes `keyDecoder`
- ownership: takes `valueDecoder`
- ownership: keeps `get` after it returns
- ownership: may call `get` more than once
- ownership: keeps `set` after it returns
- ownership: may call `set` more than once
- ownership: lends `get` its 1st argument to look at
