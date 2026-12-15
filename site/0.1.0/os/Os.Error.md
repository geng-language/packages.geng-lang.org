## Os.Error  (os 0.1.0)

Builds for native only, because it names Os.Path.

What went wrong when a program asked the operating system for something.

An error says what kind of failure it was, which call failed and on which path,
and the platform's own words for it. A program branches on the kind, which is
the same on every platform, and prints the rest.

```geng
type alias Error =
    { kind : ErrorKind, operation : String, path : Maybe Path, detail : String }
```

A failure: its kind, the call that failed, the path it was about if there
was one, and the platform's message.

`detail` is for people. It is the platform's text, differs between platforms
and between versions of one, and a program should not branch on it.

```geng
type ErrorKind
    = NotFound
    | PermissionDenied
    | AlreadyExists
    | NotADirectory
    | IsADirectory
    | DirectoryNotEmpty
    | StorageFull
    | InvalidPath
    | ConnectionRefused
    | ConnectionReset
    | TimedOut
    | Unreachable
    | Other
```

The kinds of failure a program can tell apart, after Rust's
`std::io::ErrorKind`.

A call that has to wait for a pipe or a child waits, and one the platform
interrupted is made again, so no kind says "not ready" or "interrupted".
Anything the other kinds do not name is `Other`, with the platform's message in
the error's `detail`.

The four about a connection ([`Os.Net`](Os.Net)): the other end refused it, or
reset or abandoned it after it was made; the system gave up waiting for it; or
no route reaches the address or its network. A host name that names nothing is
`NotFound`.

- implicit instances: Eq ErrorKind, Ord ErrorKind, Inspect ErrorKind

```geng
toString : Error -> String
```

An error as one line: the call, the path, and the platform's message.

    readFile /home/me/notes.txt: No such file or directory

```geng
kindToString : ErrorKind -> String
```

A kind's name, as it is written in [`ErrorKind`](#ErrorKind).
