## Html.Events  (browser 0.1.0)

Builds for js, wasm only, because it names VirtualDom.

Event handlers, and the decoder they read an event with.

A handler decodes the live event object. Stock Gren decodes it with
`Json.Decode`, whose `Value` is any JavaScript value; Geng's `Json.Value` is a
tree of its own, and an event is not one (it is large and refers back to
itself), so this module has a `Decoder` of its own with `Json.Decode`'s names.
It reads only what it is asked for, one property at a time, so a handler for
an event that comes often costs what it reads.

    onInput : (String -> msg) -> Attribute msg
    onInput tagger =
        on "input" (map tagger targetValue)

A program ported from stock changes `Json.Decode` to `Html.Events` in its
decoders, and nothing else.

## Handlers

```geng
on : String -> Decoder msg -> Attribute msg
```

Handle an event by its name: when the decoder succeeds, its message goes
to the program; when it fails, the event is ignored.

- ownership: may keep a value of type msg twice

```geng
stopPropagationOn : String -> Decoder { message : msg, stopPropagation : Bool } -> Attribute msg
```

As `on`, and the decoder also says whether the event stops here.

- ownership: may keep a value of type msg twice

```geng
preventDefaultOn : String -> Decoder { message : msg, preventDefault : Bool } -> Attribute msg
```

As `on`, and the decoder also says whether the browser's own action for
the event (a form's submission, a link's navigation) is prevented. Such a
handler is not passive, so the browser waits for it.

- ownership: may keep a value of type msg twice

```geng
custom : String -> Decoder { message : msg, stopPropagation : Bool, preventDefault : Bool } -> Attribute msg
```

Both: the message, whether the event stops here, and whether the browser's
own action is prevented.

## Mouse

```geng
onClick : msg -> Attribute msg
```

A click on the element: the `click` event.

- ownership: takes `message`
- ownership: may keep a value of type msg twice

```geng
onDoubleClick : msg -> Attribute msg
```

A double click on the element: the `dblclick` event.

- ownership: takes `message`
- ownership: may keep a value of type msg twice

```geng
onMouseDown : msg -> Attribute msg
```

A mouse button pressed over the element: the `mousedown` event.

- ownership: takes `message`
- ownership: may keep a value of type msg twice

```geng
onMouseUp : msg -> Attribute msg
```

A mouse button released over the element: the `mouseup` event.

- ownership: takes `message`
- ownership: may keep a value of type msg twice

```geng
onMouseEnter : msg -> Attribute msg
```

The pointer moving onto the element: the `mouseenter` event, which
does not bubble, so moving between its children does not repeat it.

- ownership: takes `message`
- ownership: may keep a value of type msg twice

```geng
onMouseLeave : msg -> Attribute msg
```

The pointer moving off the element: the `mouseleave` event, which does
not bubble.

- ownership: takes `message`
- ownership: may keep a value of type msg twice

```geng
onMouseOver : msg -> Attribute msg
```

The pointer moving onto the element or one of its children: the
`mouseover` event, which bubbles.

- ownership: takes `message`
- ownership: may keep a value of type msg twice

```geng
onMouseOut : msg -> Attribute msg
```

The pointer moving off the element or one of its children: the
`mouseout` event, which bubbles.

- ownership: takes `message`
- ownership: may keep a value of type msg twice

## Forms and focus

```geng
onInput : (String -> msg) -> Attribute msg
```

What an input or textarea holds, after every change to it.

- ownership: keeps `tagger` after it returns
- ownership: may call `tagger` more than once
- ownership: may keep a value of type msg twice

```geng
onCheck : (Bool -> msg) -> Attribute msg
```

Whether a checkbox is checked, after every change to it.

- ownership: keeps `tagger` after it returns
- ownership: may call `tagger` more than once
- ownership: may keep a value of type msg twice

```geng
onSubmit : msg -> Attribute msg
```

A form's submission, which is prevented, so the page stays.

- ownership: takes `message`
- ownership: may keep a value of type msg twice

```geng
onBlur : msg -> Attribute msg
```

The element losing the keyboard's focus: the `blur` event.

- ownership: takes `message`
- ownership: may keep a value of type msg twice

```geng
onFocus : msg -> Attribute msg
```

The element gaining the keyboard's focus: the `focus` event.

- ownership: takes `message`
- ownership: may keep a value of type msg twice

## What handlers read

```geng
targetValue : Decoder String
```

`event.target.value`: what an input holds.

```geng
targetChecked : Decoder Bool
```

`event.target.checked`: whether a checkbox is checked.

```geng
key : Decoder String
```

`event.key`: `"Enter"`, `"a"`, `"ArrowLeft"`.

```geng
keyCode : Decoder Int
```

`event.keyCode`, which browsers have deprecated for `key`.

```geng
modifierState : String -> Decoder Bool
```

Whether a modifier key is held, or a lock is on, during a key or pointer
event: `event.getModifierState(name)`, for the names the browser knows
(`"Shift"`, `"Control"`, `"Alt"`, `"Meta"`, `"CapsLock"`, `"AltGraph"`). A
decoder cannot call a method by itself, so this one does.
`"AltGraph"` is the AltGr key a German or Polish keyboard types `@` or `ł`
with. Windows reports it as Ctrl and Alt as well, so a program that takes
Ctrl or Alt for a shortcut asks this first. Fails on an event that has no
`getModifierState`.

## Decoders

```geng
type Decoder a
```

Reads a value out of an event: the event itself, or anything reached from
it.

```geng
decodeValue : Decoder a -> Handle -> Result String a
```

Run a decoder over a host value: an event a `value` decoder kept, or one an
extern handed back. The error says where it failed (`.target.value: not a
string`).

```geng
value : Decoder Handle
```

The host value itself, to hand to an extern: a pointer event for a canvas,
a `File` for an upload.

```geng
succeed : a -> Decoder a
```

A decoder that reads nothing and gives this value.

- ownership: takes `a`
- ownership: may keep a value of type a twice

```geng
fail : String -> Decoder a
```

A decoder that fails with this message, so a handler using it ignores
the event.

```geng
string : Decoder String
```

The value, when it is a string.

```geng
int : Decoder Int
```

A number that is a 32-bit integer.

```geng
float : Decoder Float
```

The value, when it is a number.

```geng
bool : Decoder Bool
```

The value, when it is a boolean.

```geng
field : String -> Decoder a -> Decoder a
```

A property of the value.

- ownership: may keep a value of type a twice

```geng
at : Array String -> Decoder a -> Decoder a
```

A property several steps in: `at [ "target", "value" ] string`.

- ownership: may keep a value of type a twice

```geng
index : Int -> Decoder a -> Decoder a
```

An element of an array, or of a host list such as a `TouchList` or a
`FileList`.

- ownership: may keep a value of type a twice

```geng
length : Decoder Int
```

The length of an array or a host list.

```geng
nullable : Decoder a -> Decoder (Maybe a)
```

`null` as `Nothing`, anything else by the decoder.

- ownership: may keep a value of type a twice

```geng
maybe : Decoder a -> Decoder (Maybe a)
```

`Nothing` where the decoder fails, rather than ignoring the event.

- ownership: may keep a value of type a twice

```geng
oneOf : Array (Decoder a) -> Decoder a
```

The first decoder that succeeds.

- ownership: may keep a value of type a twice

```geng
map : (a -> b) -> Decoder a -> Decoder b
```

Change what a decoder gives.

- ownership: keeps `f` after it returns
- ownership: may call `f` more than once
- ownership: may keep a value of type a twice

```geng
map2 : (a -> b -> c) -> Decoder a -> Decoder b -> Decoder c
```

Read two things and combine them. Either failing fails the whole.

- ownership: keeps `f` after it returns
- ownership: may call `f` more than once
- ownership: may keep a value of type a twice
- ownership: may keep a value of type b twice

```geng
map3 : (a -> b -> c -> d) -> Decoder a -> Decoder b -> Decoder c -> Decoder d
```

Read three things and combine them. Any failing fails the whole.

- ownership: keeps `f` after it returns
- ownership: may call `f` more than once
- ownership: may keep a value of type a twice
- ownership: may keep a value of type b twice
- ownership: may keep a value of type c twice

```geng
andThen : (a -> Decoder b) -> Decoder a -> Decoder b
```

Read one thing, then choose the next decoder by what it was.

- ownership: keeps `f` after it returns
- ownership: may call `f` more than once
- ownership: may keep a value of type a twice
