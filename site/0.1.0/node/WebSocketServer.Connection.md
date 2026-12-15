## WebSocketServer.Connection  (node 0.1.0)

Builds for js, wasm only, because it names WebSocketServer.

Read from, send to, and close WebSocket connections.

These operations return Tasks that can fail if the connection is no longer
open or if a network error occurs. This lets your application detect and
handle failures explicitly.

    WebSocketServer.Connection.send connection (WebSocketServer.TextMessage "Hello!")
        |> Task.onError (\error -> Console.writeErr (errorToString error ++ "\n"))

## Errors

```geng
type Error
```

An error from a WebSocket connection operation.

Use the `errorIs*` helper functions to check for specific error conditions,
or [`errorToString`](#errorToString) for a human-readable description.

```geng
errorCode : Error -> String
```

Get the error code, if one is available.

Network-level errors from the operating system will have a code like
`"EPIPE"` or `"ECONNRESET"`. Errors originating from the WebSocket library
itself (such as sending on a closed connection) do not have error codes and
will return an empty string.

```geng
errorToString : Error -> String
```

Get a human-readable description of the error.

```geng
errorIsConnectionNotOpen : Error -> Bool
```

If `True`, the operation failed because the WebSocket connection is not
in the open state. This is the most common error and typically occurs when
a message or close frame races with the connection closing.

```geng
errorIsConnectionReset : Error -> Bool
```

If `True`, the connection was reset by the remote peer.

```geng
errorIsBrokenPipe : Error -> Bool
```

If `True`, the write failed because the connection has been closed.

This is a system-level error that can occur when the underlying TCP socket
is closed while a write is in progress.

```geng
errorIsInvalidCloseCode : Error -> Bool
```

If `True`, [`close`](#close) was called with an invalid status code.

Valid WebSocket close codes are: 1000-1003, 1007-1014, and 3000-4999.
Codes 1004, 1005, and 1006 are reserved and cannot be sent.

```geng
errorIsCloseReasonTooLong : Error -> Bool
```

If `True`, [`close`](#close) was called with a reason string that exceeds
the WebSocket protocol limit of 123 bytes.

## Reading

```geng
readable : Connection -> Readable Message
```

The stream of incoming messages for a connection.

Read messages from it using the [`WebStream`](WebStream) module, for example
[`WebStream.read`](WebStream#read) or
[`WebStream.readUntilClosed`](WebStream#readUntilClosed). The stream closes when the
connection closes, and errors if the connection errors (observed as
`WebStream.Cancelled`).

    WebSocketServer.Connection.readable connection
        |> WebStream.read
        |> Task.andThen handleMessage

## Sending

```geng
send : Connection -> Message -> Task Error {}
```

Send a message to a specific client connection.

Use [`WebSocketServer.TextMessage`](WebSocketServer#Message) to send a text
frame or [`WebSocketServer.BinaryMessage`](WebSocketServer#Message) to send a
binary frame.

    WebSocketServer.Connection.send connection (WebSocketServer.TextMessage "Hello!")

## Closing

```geng
close : Connection -> Int -> String -> Task Error {}
```

Close a connection with a status code and reason string.

    WebSocketServer.Connection.close connection 1000 "Normal closure"

Valid close codes are 1000-1003, 1007-1014, and 3000-4999.
The reason string must not exceed 123 bytes.
