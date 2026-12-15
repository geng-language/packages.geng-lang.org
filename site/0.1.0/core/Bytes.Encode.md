## Bytes.Encode  (core 0.1.0)

Builds for every target.

Functions for turning things into bytes.

## Costs

An `Encoder` describes the bytes to write and holds its width, so building one
costs only its own parts, and `encode` allocates the result once at its exact
length and writes each piece in order at O(1) a byte: into a zero-filled buffer
on JavaScript and natively, and on the BEAM by appending to a binary, which the
emulator grows in place. [`bytes`](#bytes) copies its argument only when the
encoder is encoded. So a `sequence` built up a piece at a time and encoded once
is the linear way to join bytes, where [`Bytes.flatten`](Bytes#flatten) onto an
accumulator copies the whole accumulator each time. Each cost is per call.

```geng
type Encoder
```

Describes how to generate a sequence of bytes.

These encoders snap together with [`sequence`](#sequence) so you can start with
small building blocks and put them together into a more complex encoding.

```geng
encode : Encoder -> Bytes
```

Turn an `Encoder` into `Bytes`.

    encode (unsignedInt8     7) -- <07>
    encode (unsignedInt16 BE 7) -- <0007>
    encode (unsignedInt16 LE 7) -- <0700>

Bytes longer than 2^31 − 1, which no `Bytes` can be, end the program with a
message naming the limit, as running out of memory would;
[`encodeChecked`](#encodeChecked) answers `Nothing` instead.

The `encode` function is designed to minimize allocation. It figures out the
exact length necessary to fit everything in `Bytes` and then generate that
value directly. This is valuable when you are encoding more elaborate data:

    import Bytes exposing (Endianness(..))
    import Bytes.Encode as Encode
    import UInt16

    type alias Person =
      { age : UInt16
      , name : String
      }

    toEncoder : Person -> Encode.Encoder
    toEncoder person =
      let
        name =
          Bytes.fromString person.name
      in
      Encode.sequence
        [ Encode.unsignedInt16 BE person.age
        , Encode.unsignedInt16 BE (UInt16.fromInt (Bytes.length name))
        , Encode.bytes name
        ]

    -- encode (toEncoder ({ age = 33, name = "Tom" })) == <00210003546F6D>

Did you know it was going to be seven bytes? How about when you have a hundred
people to serialize? And when some have Japanese and Norwegian names? Having
this intermediate `Encoder` can help reduce allocation quite a lot!

It costs O(n) for the n bytes it writes, plus O(1) for each encoder in it.

```geng
encodeChecked : Encoder -> Maybe Bytes
```

[`encode`](#encode), or `Nothing` where the bytes would be longer than
2^31 − 1.

    encodeChecked (unsignedInt8 7) -- Just <07>

```geng
sequence : Array Encoder -> Encoder
```

Put together a bunch of builders. So if you wanted to encode three `Float`
values for the position of a ball in 3D space, you could say:

    import Bytes exposing (Endianness(..))
    import Bytes.Encode as Encode

    type alias Ball = { x : Float, y : Float, z : Float }

    ball : Ball -> Encode.Encoder
    ball {x,y,z} =
      Encode.sequence
        [ Encode.float32 BE x
        , Encode.float32 BE y
        , Encode.float32 BE z
        ]

It costs O(k) for k encoders, adding up their widths, and a sequence holds its
width, so nesting one in another adds O(1). A sequence whose width would pass
the largest `Int` holds that it does, which [`encode`](#encode) and
[`encodeChecked`](#encodeChecked) find.

## Integers

```geng
signedInt8 : Int8 -> Encoder
```

Encode an `Int8` in one byte.

The 8- and 16-bit encoders take the type of their width rather than an `Int`,
because an `Int` has values they cannot write: an `unsignedInt8` taking an
`Int` would have to write `300` as `44` and say nothing. A number that is
already in an `Int` is `Int8.fromInt` away, which saturates, or
`Int8.fromIntWrap`, which keeps the low bits.

It costs O(1).

```geng
signedInt16 : Endianness -> Int16 -> Encoder
```

Encode an `Int16` in two bytes.

It costs O(1).

```geng
signedInt32 : Endianness -> Int -> Encoder
```

Encode integers from `-2147483648` to `2147483647` in four bytes.

It costs O(1).

```geng
unsignedInt8 : UInt8 -> Encoder
```

Encode a `UInt8`, a byte, in one byte.

It costs O(1).

```geng
unsignedInt16 : Endianness -> UInt16 -> Encoder
```

Encode a `UInt16` in two bytes.

It costs O(1).

```geng
unsignedInt32 : Endianness -> UInt32 -> Encoder
```

Encode a `UInt32` in four bytes.

It takes a `UInt32` rather than an `Int` because an `Int` is 32 bits and
signed, so half of the range this writes is not an `Int` at all. A bit pattern
that is already in an `Int` is `UInt32.fromIntWrap` away.

It costs O(1).

## Floats

```geng
float32 : Endianness -> Float -> Encoder
```

Encode 32-bit floating point numbers in four bytes.

It costs O(1).

```geng
float64 : Endianness -> Float -> Encoder
```

Encode 64-bit floating point numbers in eight bytes.

It costs O(1).

## Bytes

```geng
bytes : Bytes -> Encoder
```

Copy bytes directly into the new `Bytes` sequence. This does not record the
length though! You usually want to say something like this:

    import Bytes exposing (Bytes, Endianness(..))
    import Bytes.Encode as Encode
    import UInt32

    png : Bytes -> Encode.Encoder
    png imageData =
      Encode.sequence
        [ Encode.unsignedInt32 BE (UInt32.fromInt (Bytes.length imageData))
        , Encode.bytes imageData
        ]

This allows you to represent the length however is necessary for your protocol.
For example, you can use [Base 128 Varints][pb] for ProtoBuf,
[Variable-Length Integers][sql] for SQLite, or whatever else they dream up.

[pb]: https://developers.google.com/protocol-buffers/docs/encoding#varints
[sql]: https://www.sqlite.org/src4/doc/trunk/www/varint.wiki

It costs O(1), and [`encode`](#encode) copies the bytes, O(n).
