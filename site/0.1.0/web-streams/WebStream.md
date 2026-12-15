## WebStream  (web-streams 0.1.0)

Builds for js, wasm only.

When moving a lot of data out and into memory, it's rare for the entire chunk of data to be moved
in a single piece. When reading data from a file on disk, or when retrieving data from a remote web
service, it's common to retrieve one chunk of data at a time and then reassemble those chunks when we
have all the pieces. In most cases, this process is handled for you automaticly.

However, it can be useful to operate on these chunks as they come in. If you're reading a compressed
file from disk, decompressing the chunks as they come in allows you utilize the pause between receiving
them, increasing the percieved performance of the operation. It also allows you to save memory by
not having to store the entire compressed file in memory before beginning the decompression process.

Streams is the abstraction that allows us to work on data that is in transit. They can also serve as
a tool for communication between different parts of your code base.

These are the WHATWG [Web Streams](https://streams.spec.whatwg.org/) that JavaScript has, as
`ReadableStream`, `WritableStream` and `TransformStream`, so this module is for programs built for
`js` (node and the browser) and `wasm`. A native or BEAM program reads and writes whole `Bytes`
instead, with the `os` and `beam` packages.

We have three kinds of streams: readable streams, writable streams, and transformation streams.

## Readable Streams

```geng
type Readable value
```

A source of data. You can only read data out of a Readable stream, not write data into it.

```geng
fromArray : Array a -> Task Error (Readable a)
```

Create a [Readable](#Readable) stream that delivers the values in the provided `Array` before
closing.

- ownership: takes `array`
- ownership: may keep a value of type a twice

```geng
read : Readable value -> Task Error value
```

Read a value off the stream. The `Task` will not succeed until a value can be read.

```geng
readBytesAsString : Readable Bytes -> Task Error String
```

Reads `Bytes` off the stream and attempt to convert it into `String`. If the conversion fails,
the stream will be cancelled.

```geng
readUntilClosed : (a -> b -> Result String b) -> b -> Readable a -> Task Error b
```

Reads values of the stream, incrementally building a value with the provided function, until
the stream is closed or some error occurs.

If the provided function returns an `Err`, the attached `String` will be used as the cancellation
reason for the stream.

- ownership: keeps `stepFn` after it returns
- ownership: may call `stepFn` more than once
- ownership: takes `init`
- ownership: may keep a value of type a twice
- ownership: may keep a value of type b twice

```geng
cancelReadable : String -> Readable value -> Task Error {}
```

Cancels the stream. This indicates a fatal error, and the given `String` should explain in a human-readable
way what that error is. If the stream contains a buffer, the buffer is dropped. It will not be possible to read
another value out of this stream.

## Writable Streams

```geng
type Writable value
```

A destination for data. You can only write data into a Writable stream, not read data out of it.

```geng
write : value -> Writable value -> Task Error (Writable value)
```

Write a value into the stream. The returned `Task` will only succeed when the written value is accepted, meaning
it is read from a [Readable](#Readable) stream, or stored in some stream buffer.

```geng
writeStringAsBytes : String -> Writable Bytes -> Task Error (Writable Bytes)
```

Converts the given `String` to `Bytes` and writes it to the stream.

```geng
writeLineAsBytes : String -> Writable Bytes -> Task Error (Writable Bytes)
```

Same as [writeStringAsBytes](#writeStringAsBytes) except a newline character is appended to the `String`
before conversion.

```geng
enqueue : value -> Writable value -> Task Error (Writable value)
```

Queue a value to be written into the stream. The returned `Task` will succeed when the value is on the stream's buffer.

The difference between this and [write](#write) is when the `Task` succeeds. Because the `Task` from this function
succeeds once the value is in a buffer, we won't be able to detect if the stream is cancelled before the value is
passed on to somewhere else. On the other hand, we can assume the `Task` succeeds as long as there is room in the
buffer, even if someone isn't actively reading from the stream.

In general you should prefer [write](#write), and reach for this function if you experience problems.

```geng
closeWritable : Writable value -> Task Error {}
```

Closes the stream. This indicates that no new values will be added to the stream after this point.

```geng
cancelWritable : String -> Writable value -> Task Error {}
```

Cancels the stream. This indicates a fatal error, and the given `String` should explain in a human-readable
way what that error is. If the stream contains a buffer, the buffer is dropped.

## Error Handling

```geng
type Error
    = Closed
    | Cancelled String
    | Locked
```

Different kind of errors that can happen when operating on a stream.

* Closed: The stream never accept/produce another value.
* Cancelled: The stream has been terminated, possibly because something went wrong. The associated `String` contains a human readable error message.
* Locked: The stream is already being read or written to. You might have to retry the operation.

- implicit instances: Eq Error, Ord Error, Inspect Error

```geng
errorToString : Error -> String
```

Give a human readable description of an error.

## Transformation Streams

```geng
type Transformation read write
```

A readable-writable stream pair. Whatever is written to the writable stream, can be retrieved from the readable stream.
After data is written, and before it is placed on the readable stream, it goes through a transformation function. This function
can alter the data, or even drop it entirely.

```geng
identityTransformation : Task x (Transformation data data)
```

A [Transformation](#Transformation) that doesn't actually transform the data written to the writable stream.

This can be useful as a communication primitive. You can pass the on the readable stream, allowing a one-way
communication to some other part of your codebase.

```geng
identityTransformationWithOptions : { readCapacity : Int, writeCapacity : Int } -> Task x (Transformation data data)
```

Same as [identityTransformation](#identityTransformation), but allows you set the capacity of the streams.
The capacity decides how many chunks a stream will store in its buffer. When a buffer is full, the stream will
stop accepting new chunks until it has room.

If you attempt to write to a [Writable](#Writable) stream with a full buffer, the write will only succeed when
there's room in the buffer again. If the stream has a capacity of 0, the write will only succeed when the value
has been read on the other end.

Attempting to read from a [Readable](#Readable) stream with a full buffer will succeed instantly. If the buffer is
empty or capacity is 0, the read will succeed once there's a value to be read.

```geng
nullTransformation : data -> Task x (Transformation data data)
```

A [Transformation](#Transformation) that ignores all data written to it. The readable stream never outputs data,
but is closed whenever the writable stream is closed.

- ownership: takes `initialState`
- ownership: may keep a value of type data twice

```geng
type CustomTransformationAction state value
    = UpdateState state
    | Send { state : state, send : Array value }
    | Close (Array value)
    | Cancel String
```

When defining a custom [Transformation](#Transformation), you need to specify how the data coming in is handled.

* UpdateState: Update the internal state of the [Transformation](#Transformation), no values are passed to the readable
stream.
* Send: Update the internal state and make chunks available for reading.
* Close: Make the given chunks available for reading, and close the streams.
* Cancel: Cancel both streams with a human-readable error message.

- implicit instances: (Eq state, Eq value) => Eq (CustomTransformationAction state value), (Ord state, Ord value) => Ord (CustomTransformationAction state value), (Inspect state, Inspect value) => Inspect (CustomTransformationAction state value)

```geng
customTransformation : (state -> input -> CustomTransformationAction state output) -> state -> Task x (Transformation input output)
```

Create your very own [Transformation](#Transformation). The stream-pair holds state and is free to alter,
batch, combine or even drop whatever data is coming in.

- ownership: keeps `fn` after it returns
- ownership: may call `fn` more than once
- ownership: takes `initialState`
- ownership: lends `fn` its 1st argument to look at

```geng
customTransformationWithOptions : (state -> input -> CustomTransformationAction state output) -> { initialState : state, readCapacity : Int, writeCapacity : Int } -> Task x (Transformation input output)
```

Same as [customTransformation](#customTransformation), except you can define the capacity for each stream.

- ownership: keeps `fn` after it returns
- ownership: may call `fn` more than once
- ownership: takes its 2nd argument
- ownership: lends `fn` its 1st argument to look at

```geng
readable : Transformation read write -> Readable read
```

Retrieve the [Readable](#Readable) stream of a [Transformation](#Transformation).

```geng
writable : Transformation read write -> Writable write
```

Retrieve the [Writable](#Writable) stream of a [Transformation](#Transformation).

```geng
pipeThrough : Transformation input output -> Readable input -> Task Error (Readable output)
```

When data becomes available on a [Readable](#Readable) stream, immediatly write that data to
the [Transformation](#Transformation). This will lock both streams, and closing one will close
the other.

On success, the [Readable](#Readable) stream of the [Transformation](#Transformation) is returned.

```geng
awaitAndPipeThrough : Task Error (Transformation input output) -> Readable input -> Task Error (Readable output)
```

Same as [pipeThrough](#pipeThrough), except the [Transformation](#Transformation) is resolved from a
`Task`.

- ownership: may keep a value of type input twice

```geng
pipeTo : Writable data -> Readable data -> Task Error {}
```

When data becomes available on a [Readable](#Readable) stream, immediatly write that data to
the [Writable](#Writable) stream. This will lock both streams, and closing one will close
the other. The `Task` will resolve once the [Writable](#Writable) stream is closed.

## Useful Transformation Streams

```geng
textEncoder : Task x (Transformation String Bytes)
```

Transforms `String` to `Bytes`

```geng
textDecoder : Task x (Transformation Bytes String)
```

Transforms `Bytes` to `String`. If the conversion fails, the streams will be cancelled.

```geng
gzipCompression : Task x (Transformation Bytes Bytes)
```

Compress `Bytes` using the `gzip` algorithm.

```geng
deflateCompression : Task x (Transformation Bytes Bytes)
```

Compress `Bytes` using the `deflate` algorithm.

```geng
deflateRawCompression : Task x (Transformation Bytes Bytes)
```

Compress `Bytes` using the `deflate` algorithm, without leading headers.

```geng
gzipDecompression : Task x (Transformation Bytes Bytes)
```

Decompress `Bytes` using the `gzip` algorithm.

```geng
deflateDecompression : Task x (Transformation Bytes Bytes)
```

Decompress `Bytes` using the `deflate` algorithm.

```geng
deflateRawDecompression : Task x (Transformation Bytes Bytes)
```

Decompress `Bytes` using the `deflate` algorithm, without leading headers.
