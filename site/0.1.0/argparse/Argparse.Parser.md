## Argparse.Parser  (argparse 0.1.0)

Builds for every target.

A module for parsing arguments from the command line. With this you can turn the following

   mycmd greet --overwrite file.txt

Into a data structure.

* `mycmd` is the [Application](#App)
* `greet` is the [Command](#Command)
* `--overwrite` is a [Flag](#FlagParser)
* `file.txt` is an [Argument](#ArgumentParser)

## Application

```geng
type alias App result =
    { name : String, version : String, commands : GroupParser result, intro : Document, outro : Document }
```

Defines a command line application.

* `name` is the name of the application
* `version` is the application version
* `commands` is a group of commands that this application recognizes
* `intro` and `outro` is used when the user calls the application without
any arguments. They define what text comes before and after the list of
supported commands.

```geng
run : Array String -> App result -> CommandParseResult result
```

Takes input from the user in the form of an `Array` of `String`, and parses it according
to the given `App` definition.

- ownership: may keep a value of type result twice

```geng
runCommand : String -> Array String -> Command args flags result -> CommandParseResult result
```

Parses tokens against a *single* [Command](#Command), without first
consuming a command word. Use this to build a tool that has no sub-commands —
just flags and arguments, like `mytool --loud World` — where [run](#run) would
otherwise treat the first token (`--loud`) as a command name.

`appName` is only used to render the usage line in `--help` output. The command
word in `--help` comes from `spec.word`; pass an empty `word` for a rootless
tool so the usage line reads `mytool <args>`. `--help` (and its alias `-h`) is
handled here (it yields [HelpText](#CommandParseResult)); `--version`, being application-level,
is not — intercept it yourself, as [Argparse.Program.runRoot](Argparse.Program#runRoot)
does.

## Command

```geng
type alias Command args flags result =
    { word : String, arguments : ArgumentParser args, flags : FlagParser flags, commonDescription : Maybe String, summary : String, example : Document, builder : args -> flags -> result }
```

Definition of a command.

- `word` — the sub-command word the user types (e.g. `"add"` → `todo add …`).
- `arguments` — the positional arguments this command accepts.
- `flags` — the flags this command accepts.
- `commonDescription` — if `Just`, a one-line description shown next to this
  command in the app-level `--help` listing. Pass `Nothing` to hide the command
  from that listing.
- `summary` — a sentence or two shown at the top of this command's own
  `--help` page.
- `example` — a usage example rendered below the summary on this command's
  `--help` page.
- `builder` — converts the parsed arguments and flags into your own command
  type.

```geng
type CommandParseResult a
    = UnknownCommand String
    | BadFlags FlagParserError
    | BadArguments ArgumentParserError
    | HelpText Document
    | Success a
```

The result of parsing user input.

- implicit instances: Eq a => Eq (CommandParseResult a), Inspect a => Inspect (CommandParseResult a)

## Groups

```geng
type GroupParser result
```

A parser for a group, or collection, of commands. Build one with
[defineGroup](#defineGroup), then pipe it through [withCommand](#withCommand)
and [withPrefix](#withPrefix) to register each command word:

    commands : Argparse.Parser.GroupParser Command
    commands =
        Argparse.Parser.defineGroup
            |> Argparse.Parser.withCommand addCommand    -- word = "add"
            |> Argparse.Parser.withCommand listCommand   -- word = "list"
            |> Argparse.Parser.withPrefix "remote" remoteCommands

Given an app named `"mytool"`, the resulting CLI accepts:

    mytool add ...
    mytool list
    mytool remote ...

Pass the resulting `GroupParser` as the `commands` field of [App](#App).

```geng
defineGroup : GroupParser result
```

Defines an empty group of commands. To add commands to this group, you'll
need to use [withCommand](#withCommand) and [withPrefix](#withPrefix).

```geng
withCommand : Command args flags result -> GroupParser result -> GroupParser result
```

Returns a new group that contains the given command. If there are multiple
commands in the group with the same `word`, then the last registered command
wins.

    Argparse.Parser.defineGroup
        |> Argparse.Parser.withCommand
            { word = "greet"
            , arguments = Argparse.Parser.oneArg { value = Argparse.Parser.stringParser, help = "Name to greet" }
            , flags = Argparse.Parser.noFlags
            , commonDescription = Just "Say hello."
            , summary = "The `greet` command prints a greeting:"
            , example = PP.words "mytool greet Alice"
            , builder = \name _flags -> Greet name
            }

This makes `mytool greet Alice` a valid invocation.

- ownership: may keep a value of type args twice
- ownership: may keep a value of type flags twice

```geng
withPrefix : String -> GroupParser result -> GroupParser result -> GroupParser result
```

Embeds a group of commands into an existing group, accessible by the given prefix.

    remoteCommands : Argparse.Parser.GroupParser Command
    remoteCommands =
        Argparse.Parser.defineGroup
            |> Argparse.Parser.withCommand addRemoteCommand    -- word = "add"
            |> Argparse.Parser.withCommand listRemoteCommand   -- word = "list"

    Argparse.Parser.defineGroup
        |> Argparse.Parser.withPrefix "remote" remoteCommands

This makes `mytool remote add ...` and `mytool remote list` valid invocations.
`mytool remote --help` lists the commands under the prefix.

- ownership: may keep a value of type result twice

## Arguments

```geng
type alias ValueParser val =
    { label : String, fn : String -> Maybe val, examples : Array String }
```

Defines how a raw string argument is converted to a typed value.

* `label` — the placeholder name shown in usage lines, e.g. `"count"` renders as `<count>`
* `fn` — converts the raw string to the target type; return `Nothing` to signal a parse failure
* `examples` — one or more example values shown in `--help` output

For example, an integer parser:

    intParser : Argparse.Parser.ValueParser Int
    intParser =
        { label = "count"
        , fn = String.toInt
        , examples = [ "1", "10" ]
        }

    -- mytool run --limit 5
    Argparse.Parser.flag (Argparse.Parser.LongOnly "limit") intParser "Maximum number of items"

```geng
type alias Arg val =
    { value : ValueParser val, help : String }
```

A single positional argument: a [ValueParser](#ValueParser) plus a `help`
string describing what the argument means. The help is shown, per argument, in
the command's `--help` output.

```geng
type ArgumentParser val
```

Arguments are values that a [Command](#Command) requires to function. An `ArgumentParser`
is a way of converting an arbitrary number of `String` inputs into Gren values.

```geng
type ArgumentParserError
    = ArgumentParserWrongArity { expected : Int, actual : Int }
    | ArgumentParserInvalidArgument { argument : String, title : String, examples : Array String }
```

There are mainly two things that can go wrong when parsing arguments. You can either get an
unexpected number of arguments or one or more of those arguments may fail to parse.

- implicit instances: Eq ArgumentParserError, Ord ArgumentParserError, Inspect ArgumentParserError

```geng
argumentErrorPrettified : ArgumentParserError -> Document
```

Turns an [ArgumentParserError](#ArgumentParserError) into a prettified `String`.

```geng
noArgs : ArgumentParser {}
```

Some [Command](#Command)s doesn't require arguments. This parser checks that exactly 0
arguments were provided.

```geng
oneArg : Arg val -> ArgumentParser val
```

Parses exactly one argument.

```geng
twoArgs : (a -> b -> c) -> Arg a -> Arg b -> ArgumentParser c
```

Parses exactly two arguments.

- ownership: keeps `combine` after it returns
- ownership: may call `combine` more than once

```geng
threeArgs : (a -> b -> c -> d) -> Arg a -> Arg b -> Arg c -> ArgumentParser d
```

Parses exactly three arguments.

- ownership: keeps `combine` after it returns
- ownership: may call `combine` more than once

```geng
zeroOrMoreArgs : Arg val -> ArgumentParser (Array val)
```

Parses zero or more arguments of a single type.

```geng
oneOrMoreArgs : Arg val -> ArgumentParser (Array val)
```

Parses one or more arguments of a single type. Like
[zeroOrMoreArgs](#zeroOrMoreArgs), but fails if no arguments are given.

```geng
optionalArg : Arg val -> ArgumentParser (Maybe val)
```

Parses an optional single argument: zero arguments yields `Nothing`, exactly
one yields `Just` the parsed value, and anything more is an error.

```geng
oneArgThenRest : Arg val -> ArgumentParser { first : val, rest : Array String }
```

One argument, then the rest kept as they were given: for a command that
runs another program, such as `mytool run <program> [-- <argument>...]`, where
the rest are that program's. An argument that looks like a flag (`-v`,
`--verbose`) is read as one of this command's flags, so the rest go after `--`
when they include one: `mytool run app -- -v`.

    parsed : ArgumentParser { first : String, rest : Array String }
    parsed =
        oneArgThenRest { value = stringParser, help = "The program to run" }

```geng
mapArgs : (a -> b) -> ArgumentParser a -> ArgumentParser b
```

Maps a successfully parsed set of arguments into something else.

- ownership: keeps `mapper` after it returns
- ownership: may call `mapper` more than once

```geng
oneOfArgs : Array (ArgumentParser val) -> ArgumentParser val
```

A list of parsers that will be tried one after another until one
succeeds.

Its usage is its branches', separated by `|`: in brackets when a branch takes
no arguments, as `[<version> | <lower> <upper>]`, and otherwise in
parentheses when there is more than one, as `(<file> | <from> <to>)`.

- ownership: may keep a value of type val twice

## Flags

```geng
type FlagParser val
```

Flags are prefixed with `--` and are meant to customize a command.
Build a `FlagParser` by seeding [initFlags](#initFlags) with a record constructor,
then chaining [toggle](#toggle) and [flag](#flag):

    type alias MyFlags =
        { verbose : Bool
        , output : Maybe Path
        }

    myFlags : Argparse.Parser.FlagParser MyFlags
    myFlags =
        Argparse.Parser.initFlags (\verbose output -> { verbose = verbose, output = output })
            |> Argparse.Parser.toggle
                (Argparse.Parser.Both { long = "verbose", short = "v" })
                "Show detailed output"
            |> Argparse.Parser.flag
                (Argparse.Parser.LongOnly "output")
                (Argparse.Parser.pathParser Path.fromPosixString)
                "Write output to this file"

This accepts `--verbose` (or `-v`) and `--output <path>`:

    mytool run --verbose --output build/result.txt

```geng
type FlagName
    = LongOnly String
    | ShortOnly String
    | Both { long : String, short : String }
```

The name(s) by which a flag is known on the command line. A flag may have
a long form (`--verbose`), a short form (`-v`), or both. At least one must be
provided when calling [toggle](#toggle) or [flag](#flag).

- implicit instances: Eq FlagName, Ord FlagName, Inspect FlagName

```geng
type FlagParserError
    = FlagParserFoundValueOnToggle { knownFlags : KnownFlags, flagName : String }
    | FlagParserMissingValue { knownFlags : KnownFlags, flagName : String }
    | FlagParserInvalidValue { knownFlags : KnownFlags, flagName : String }
    | FlagParserUnknownFlag { knownFlags : KnownFlags, flagName : String }
    | FlagParserMissingRequiredFlag { knownFlags : KnownFlags, flagName : String }
```

There are several things that can go wrong when parsing flags:

* The parser can find an associated value for a flag that requires none.
* The parser might not find an associated value for a flag that does require one.
* The associated value might fail to parse.
* The flag might be unknown.

- implicit instances: Eq FlagParserError, Inspect FlagParserError

```geng
flagErrorPrettified : FlagParserError -> Document
```

Returns a prettified error message for the given [FlagParserError](#FlagParserError).

```geng
noFlags : FlagParser {}
```

A parser that verifies that no flags have been provided.

```geng
initFlags : a -> FlagParser a
```

Defines an empty group of flags. You'll need to register flags using the
[toggle](#toggle) and [flag](#flag) functions.

- ownership: takes `value`
- ownership: may keep a value of type a twice

```geng
toggle : FlagName -> String -> FlagParser (Bool -> b) -> FlagParser b
```

Defines a flag that doesn't require an associated value. We're simply checking
if the flag is present or not.

```geng
flag : FlagName -> ValueParser a -> String -> FlagParser (Maybe a -> b) -> FlagParser b
```

Defines a flag that requires an associated value.

```geng
requiredFlag : FlagName -> ValueParser a -> String -> FlagParser (a -> b) -> FlagParser b
```

Like [flag](#flag), but the flag *must* be provided. It fills its
constructor argument with the parsed value directly (`a`, not `Maybe a`), and if
the flag is absent the whole parse fails with
[FlagParserMissingRequiredFlag](#FlagParserError). Use it for inputs a command
cannot run without, when a positional argument would be awkward — for example
several unordered path options:

    Argparse.Parser.initFlags
        (\app cov index out -> { app = app, cov = cov, index = index, out = out })
        |> Argparse.Parser.requiredFlag (Argparse.Parser.LongOnly "app") (Argparse.Parser.pathParser Path.fromPosixString) "The application to inspect"
        |> Argparse.Parser.requiredFlag (Argparse.Parser.LongOnly "cov") (Argparse.Parser.pathParser Path.fromPosixString) "The coverage directory"
        |> Argparse.Parser.requiredFlag (Argparse.Parser.LongOnly "index") (Argparse.Parser.pathParser Path.fromPosixString) "The index file"
        |> Argparse.Parser.flag (Argparse.Parser.LongOnly "out") (Argparse.Parser.pathParser Path.fromPosixString) "Where to write the result"

It composes in the same `initFlags` chain as [flag](#flag) and
[toggle](#toggle); required flags are marked as such in `--help`.

## Common parsers

```geng
pathParser : (String -> path) -> ValueParser path
```

For a path, like `/some/path/file.txt`, made by the platform's own
function from a string: node's `FileSystem.Path.fromPosixString`, or
`os`'s `Os.Path.fromString`. The package belongs to no platform, so the
path type is the caller's. An empty value names no path and is refused
(`--output=`).

    Argparse.Parser.pathParser Path.fromPosixString

- ownership: keeps `fromString` after it returns
- ownership: may call `fromString` more than once

```geng
stringParser : ValueParser String
```

For any plain `String` value.

```geng
intParser : ValueParser Int
```

For any `Int` value.
