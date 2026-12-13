## Outbound  (core 7.4.2)

Builds for every target.

Handing a value to Erlang through a row that takes anything at all.

[`Inbound`](Inbound) is the way in: a row answers a `Handle` and the Geng
function around it turns the `Handle` into the type its caller asked for. This
is the way out, and it is needed for the same reason. A row whose argument
could be anything — a message, a request — takes a `Handle`, so the backend
has no declared type to convert the value from, and a `Dict` or a `Set` would
leave as the tree Geng holds it as rather than as the Erlang map every other
crossing makes of it:

    cast : Outbound request => Pid -> request -> Task x {}
    cast server request =
        castExtern server (outbound request)

The constraint travels to every caller, so the value is converted at the type
it is used at. Every type has an instance without asking, as it has
[`Inbound`](Inbound): the conversion is the one the compiler generates for a
declared type, and a type with nothing to convert in it converts to itself.

On JavaScript nothing is converted, as for every `js` row: the value is the
term.

## Costs

On JavaScript nothing is converted and `outbound` answers the value; natively
it boxes the value's slot, one allocation; on the BEAM the
backend generates, for each type it is used at, a conversion that walks the
value into the shape every `beam` package is promised, a record a map and a
`Dict` or a `Set` an Erlang map, so its cost grows with the value. Costs are
per call.

- `outbound`: It costs O(1) on JavaScript, one allocation natively, and on the
  BEAM O(the size of the value), each `Dict` or `Set` of n entries becoming an
  Erlang map of n insertions.

```geng
class Outbound a where
    outbound : a -> Handle
```

Types a value can be handed to Erlang as. `outbound value` is the value
in the shape every `beam` package is promised: a record is a map, a
custom type is a tuple headed by its constructor — one flat tuple, the record's
fields in alphabetical order, when its one field is a record — and a
`Dict` or a `Set` is an Erlang map.
