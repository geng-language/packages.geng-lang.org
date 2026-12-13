## Toml.Decode  (toml 1.1.0)

Builds for every target.

Reading a TOML file into your own types.

    type alias Config =
        { host : String, port : Int, debug : Bool }

    config : Decoder Config
    config =
        Decode.map3 (\host p debug -> { host = host, port = p, debug = debug })
            (Decode.field "host" Decode.string)
            (Decode.field "port" Decode.int)
            (Decode.field "debug" Decode.bool)

    Decode.fromBytes config source

The shape will be familiar from `Json.Decode`, and so will the reason for it: a
config file is data of an unknown shape until something checks, and a decoder is
that check written down once, in the same place as the thing it produces.

This is the convenient layer, not the only one. A program that wants the whole
tree can ask for [`table`](#table) and walk
[`Toml.Table`](Toml-Table) itself, and one that wants to *edit* a file rather
than read it wants [`Toml.Ast`](Toml-Ast) instead -- decoding, by design, throws
away everything an edit needs.


## A real example

The file from <https://toml.io>:

    [owner]
    name = "Tom Preston-Werner"
    dob = 1979-05-27T07:32:00-08:00

    [database]
    enabled = true
    ports = [ 8000, 8001, 8002 ]
    data = [ ["delta", "phi"], [3.14] ]
    temp_targets = { cpu = 79.5, case = 72.0 }

    [servers]

    [servers.alpha]
    ip = "10.0.0.1"
    role = "frontend"

    [servers.beta]
    ip = "10.0.0.2"
    role = "backend"

One value at a time, to show what each decoder does:

    Decode.fromString (Decode.at [ "owner", "name" ] Decode.string) source
    --> Ok "Tom Preston-Werner"

    Decode.fromString (Decode.at [ "owner", "dob" ] Decode.offsetDateTime) source
    --> Ok <1979-05-27T07:32:00-08:00, offset kept as -08:00>

    Decode.fromString (Decode.at [ "database", "ports" ] (Decode.array Decode.int)) source
    --> Ok [ 8000, 8001, 8002 ]

`temp_targets` and `servers` are both tables whose *keys are data* -- one is an
inline table and the other is three headers, and neither difference reaches this
layer. [`dict`](#dict) is the decoder for both:

    Decode.fromString (Decode.at [ "database", "temp_targets" ] (Decode.dict Decode.float)) source
    --> Ok (Dict.fromArray [ { key = "case", value = 72 }, { key = "cpu", value = 79.5 } ])

    Decode.fromString (Decode.field "servers" (Decode.dict (Decode.field "ip" Decode.string))) source
    --> Ok (Dict.fromArray [ { key = "alpha", value = "10.0.0.1" }, { key = "beta", value = "10.0.0.2" } ])

And the whole thing at once, which is how a program would really read it:

    type alias Config =
        { owner : String
        , ports : Array Int
        , servers : Dict String Server
        }

    type alias Server =
        { ip : String, role : String }

    server : Decoder Server
    server =
        Decode.map2 (\ip role -> { ip = ip, role = role })
            (Decode.field "ip" Decode.string)
            (Decode.field "role" Decode.string)

    config : Decoder Config
    config =
        Decode.map3 (\owner ports servers -> { owner = owner, ports = ports, servers = servers })
            (Decode.at [ "owner", "name" ] Decode.string)
            (Decode.at [ "database", "ports" ] (Decode.array Decode.int))
            (Decode.field "servers" (Decode.dict server))

`data = [ ["delta", "phi"], [3.14] ]` is the awkward one, and deliberately so:
TOML 1.1 lets an array hold values of different types, and Geng does not. There
is no `Array a` to decode that into, so something has to say what the two arms
have in common. [`oneOf`](#oneOf) is where that is said:

    Decode.fromString
        (Decode.at [ "database", "data" ]
            (Decode.array
                (Decode.oneOf
                    [ Decode.array Decode.string
                    , Decode.map (Array.map String.fromFloat) (Decode.array Decode.float)
                    ]
                )
            )
        )
        source
    --> Ok [ [ "delta", "phi" ], [ "3.14" ] ]

When it goes wrong, the error says where. The path is the one you asked for, not
the one the file happens to use:

    Decode.fromString (Decode.at [ "owner", "email" ] Decode.string) source
        |> Result.mapError Decode.errorToString
    --> Err "at owner.email: no such key"

    Decode.fromString (Decode.at [ "database", "enabled" ] Decode.int) source
        |> Result.mapError Decode.errorToString
    --> Err "at database.enabled: expected an integer, found a boolean"


## `int` is the one to read the docs for

TOML integers have no width here: they are `BigInt`s, because a `BigInt` can
hold `9223372036854775807` and an `Int` cannot. [`int`](#int) therefore
*fails* on a number outside the range of an `Int` rather than handing back a
number that is nearly right. If you want the whole
value, ask for [`bigInt`](#bigInt).

```geng
type Decoder a
```

Something that knows how to turn a TOML value into an `a`, or say why it
cannot.

```geng
type Error
    = Syntax Error
    | Semantics Error
    | Field { name : String, inner : Error }
    | Index { at : Int, inner : Error }
    | Expected { wanted : String, found : String }
    | OneOfFailed (Array Error)
    | Custom String
```

Why a file did not become the value you asked for.

The first two are about the file and the rest are about the shape of what was in
it. `Field` and `Index` wrap the error underneath them, so the whole chain says
where it happened -- which is what [`errorToString`](#errorToString) renders as a
path.

- implicit instances: Eq Error, Ord Error, Inspect Error

## Running a decoder

```geng
fromBytes : Decoder a -> Bytes -> Result Error a
```

Parse, check and decode, in one call. The entry point to reach for.

Bytes rather than a string for the reason [`Toml.parseBytes`](Toml#parseBytes)
gives: an encoding error cannot be found once the bytes are gone.

```geng
fromString : Decoder a -> String -> Result Error a
```

The same for text you already have. It cannot detect an encoding error --
see [`Toml.parse`](Toml#parse).

```geng
fromDocument : Decoder a -> Document -> Result Error a
```

Decode a document that has already been parsed.

For a caller who is holding one because they are also *editing* it -- see
[`Toml.Edit`](Toml-Edit) -- and would rather not parse the file twice. The
document is lowered to a table on the way, which is where a file is rejected for
the things a grammar cannot see, so this can fail with a `Semantics` error that
[`fromTable`](#fromTable) never can.

```geng
fromTable : Decoder a -> Table -> Result Error a
```

Run a decoder against a table you already have.

```geng
errorToString : Error -> String
```

An error as a line of text, with the path to where it happened.

    "at server.ports[2]: expected an integer, found a string"

## Primitives

```geng
string : Decoder String
```

A TOML string.

```geng
bool : Decoder Bool
```

A TOML boolean.

```geng
int : Decoder Int
```

A TOML integer, as a Geng `Int`.

Fails when the number is outside the range of an `Int`. That is a refusal rather
than a rounding, and it is the whole reason [`bigInt`](#bigInt) exists.

```geng
float : Decoder Float
```

A TOML float, as a Geng `Float`.

`inf` and `nan` come through as the `Float` values of those names. A finite one
is converted from its exact decimal, and *that* conversion is where precision is
lost -- `0.1` in the file is exactly `0.1` until this point. Ask for
[`bigDecimal`](#bigDecimal) to keep it.

```geng
bigInt : Decoder BigInt
```

A TOML integer at its full width, whatever that is.

```geng
bigDecimal : Decoder BigDecimal
```

A finite TOML float as an exact decimal.

`inf` and `nan` are not decimals and fail here; [`float`](#float) is the one
that takes them.

## Dates and times

```geng
offsetDateTime : Decoder DateTime
```

`1979-05-27T07:32:00-08:00`: a date and time that names a moment.

```geng
localDateTime : Decoder DateTime
```

`1979-05-27T07:32:00`: a date and time that does not.

```geng
localDate : Decoder Date
```

`1979-05-27`.

```geng
localTime : Decoder Time
```

`07:32:00`.

## Structures

```geng
array : Decoder a -> Decoder (Array a)
```

An array, with every element read the same way.

Both kinds of TOML array are accepted: a `[ ... ]` literal and one built out of
`[[ ... ]]` headers. They are the same array to a reader, and the difference is
only about what may be done to them in the file.

- ownership: may keep a value of type a twice

```geng
dict : Decoder a -> Decoder (Dict String a)
```

A table, with every value read the same way. For a table whose keys are
data rather than structure.

- ownership: may keep a value of type a twice

```geng
table : Decoder Table
```

The table itself, undecoded, for walking by hand.

```geng
value : Decoder Value
```

The value itself, undecoded.

## Fields

```geng
field : String -> Decoder a -> Decoder a
```

The value under a key.

- ownership: may keep a value of type a twice

```geng
at : Array String -> Decoder a -> Decoder a
```

The value under a path of keys, which is what a `[a.b.c]` header wrote.

    Decode.at [ "servers", "alpha", "ip" ] Decode.string

- ownership: may keep a value of type a twice

```geng
optionalField : String -> Decoder a -> Decoder (Maybe a)
```

The value under a key, or `Nothing` when there is no such key.

A key that *is* there but holds the wrong kind of value is still an error. Use
`maybe (field ...)` for the reading that forgives that too.

- ownership: may keep a value of type a twice

## Combining

```geng
succeed : a -> Decoder a
```

A decoder that always produces this value and reads nothing.

- ownership: takes `found`
- ownership: may keep a value of type a twice

```geng
fail : String -> Decoder a
```

A decoder that always fails with this message.

```geng
map : (a -> b) -> Decoder a -> Decoder b
```

Transform what a decoder produces.

- ownership: keeps `change` after it returns
- ownership: may call `change` more than once

```geng
map2 : (a -> b -> c) -> Decoder a -> Decoder b -> Decoder c
```

Combine two decoders.

- ownership: keeps `combine` after it returns
- ownership: may call `combine` more than once
- ownership: may keep a value of type a twice
- ownership: may keep a value of type b twice

```geng
map3 : (a -> b -> c -> d) -> Decoder a -> Decoder b -> Decoder c -> Decoder d
```

Combine three.

- ownership: keeps `combine` after it returns
- ownership: may call `combine` more than once
- ownership: may keep a value of type a twice
- ownership: may keep a value of type b twice
- ownership: may keep a value of type c twice
- ownership: may keep a value of type d twice

```geng
andMap : Decoder a -> Decoder (a -> b) -> Decoder b
```

Combine any number, by pipeline.

    Decode.succeed Config
        |> Decode.andMap (Decode.field "host" Decode.string)
        |> Decode.andMap (Decode.field "port" Decode.int)
        |> Decode.andMap (Decode.field "debug" Decode.bool)

- ownership: may keep a value of type a twice
- ownership: may keep a value of type b twice

```geng
andThen : (a -> Decoder b) -> Decoder a -> Decoder b
```

Decide what to read next from what was just read.

- ownership: keeps `next` after it returns
- ownership: may call `next` more than once
- ownership: may keep a value of type a twice

```geng
oneOf : Array (Decoder a) -> Decoder a
```

The first decoder that succeeds.

- ownership: may keep a value of type a twice

```geng
maybe : Decoder a -> Decoder (Maybe a)
```

`Nothing` instead of an error.

- ownership: may keep a value of type a twice

```geng
lazy : ({} -> Decoder a) -> Decoder a
```

Defer building a decoder, for one that refers to itself.

- ownership: keeps `build` after it returns
- ownership: may call `build` more than once
