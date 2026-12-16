## Compiler.Parse.Module  (compiler-common 0.1.0)

Builds for every target.

This will let you parse entire modules of Geng code.

```geng
parser : Parser Context Error Module
```

Use this to parse an entire module (file) of Geng code.

    String.Parser.run parser Compiler.Parse.Context.empty source

```geng
headerParser : Parser Context Error { name : Located String, exports : Exposing }
```

A module's header alone: its name and what it exposes, read without the
rest of the module, for a tool that only asks which modules expose a name,
as `geng test` asks which modules expose `tests`. It stops after the `exposing` list and asks nothing of what
follows it.

```geng
type Error
    = ExpectedKeyword String
    | ExpectedChar Char
    | VariableError Error
    | OperatorError Error
    | ExpectedIntPrecedence
    | DeclarationError Error
    | SpaceError Error
    | ExpectedEnd
    | InvalidModuleName String
    | RemovedModuleHeader String
    | ImportNotAtColumnOne
```

The kind of errors that can happen while parsing Geng modules.

- implicit instances: Eq Error, Ord Error, Inspect Error

```geng
errorToString : Error -> String
```

Returns a human-readable description of an `Error`.

```geng
errorsToString : String -> Array (DeadEnd Context Error) -> String
```

Use this when parsing fails to give the user a good idea
of where the parser failed, and why.

    import Compiler.Parse.Module as PM
    import Compiler.Parse.Context as Context
    import String.Parser.Advanced as Parser

    when Parser.run PM.parser Context.empty source is
        Ok _ -> 
            "Parsed OK"

        Err errs ->
            PM.errorsToString source errs
