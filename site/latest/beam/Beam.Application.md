## Beam.Application  (beam 0.1.0)

Builds for beam only.

An OTP application's configuration, read from Geng.

A release sets an application's environment in its `sys.config`, as
`{Application, [{Key, Value}, ...]}`, and the application's `.app` can give
defaults. [`getEnv`](#getEnv) reads a key of the application the calling code
runs in, and [`getEnvOf`](#getEnvOf) a key of any application:

    port : Task Application.ConfigError Int
    port =
        Application.getEnv "port"

**A value is checked against the type the program asks for**, as everything
Erlang hands Geng is: a value that is not one is a boundary crash naming the
key, so a misconfigured release stops where it reads the key, not somewhere
later. A value is in the shape Geng gives Erlang — a record is a map with atom
keys, a custom type a tagged tuple — and **a `String` is a binary**: write
`<<"text">>` in `sys.config`, since a quoted `"text"` there is an Erlang list.

A key is an atom, and so a fixed name.

```geng
getEnv : Inbound a => String -> Task ConfigError a
```

A key of the application the calling code runs in.

```geng
getEnvOf : Inbound a => String -> String -> Task ConfigError a
```

A key of the named application.

```geng
type ConfigError
    = NotSet String
    | NoApplication
```

Why a key could not be read: the application has no such key, or the
calling code runs in no application at all — an escript, or an Erlang process
that is no application's.

- implicit instances: Eq ConfigError, Ord ConfigError, Inspect ConfigError
