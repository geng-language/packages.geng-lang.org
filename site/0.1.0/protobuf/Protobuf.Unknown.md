## Protobuf.Unknown  (protobuf 0.1.0)

Builds for every target.

The fields a message holds that its schema does not name.

proto3 keeps them: a program that reads a message written against a
newer schema, changes one field and writes it back must not drop the fields it
did not know about. Every message `geng generate protobuf` generates has one more record
field, `unknown_fields : Array Protobuf.Unknown.Field`, and a name with an
underscore in the middle is one that no proto field name mangles to.

A field is kept as the wire gave it, decoded only as far as its wire type says:
a varint is a number, a length-delimited payload is bytes. That is what C++'s
`UnknownFieldSet` keeps too, and it is why writing one back is canonical rather
than a copy of the input -- a varint that arrived in more bytes than it needed
is written in as few as it needs.

```geng
type Field
    = Field { number : Int, value : Value }
```

One field: its number, and its value.

A custom type rather than an alias of the record, because a record that is the
argument of a type constructor has no `Eq`, `Ord` or `Inspect`. `Array` of
this record would make every message holding one lose all three.

- implicit instances: Eq Field, Inspect Field

```geng
type Value
    = Varint UInt64
    | Fixed64 UInt64
    | Delimited Bytes
    | Group (Array Field)
    | Fixed32 UInt32
```

A value, by wire type.

`Group` is wire types 3 and 4 together, which proto3 cannot declare but can
receive from a proto2 writer. Its fields are kept in the order they arrived.

- implicit instances: Eq Value, Inspect Value
