## Task.Context  (core 7.4.2)

Builds for every target.

A task's context: strings, by key, that a task and every task it starts
carry with them, and that no other task sees — a request's id, a trace id, a
tenant. It is what `Log.withFields` puts on every line a request logs.

    handle : Request -> Task Never Response
    handle request =
        respond request
            |> Task.Context.with (Dict.singleton "request" request.id)

Inside `respond`, `Task.Context.get "request"` is the id, and so it is inside
every task `respond` starts: a `Task.concurrent`, `Task.race` or
`Task.parallel` child, or a `Process.spawn`. When `respond` ends, by
succeeding, failing or being cancelled, the context is what it was before.

Every value is a `String`, so no two libraries can disagree about what a key
holds; a number goes in as its digits.


## Reading

## Costs

A context is an array of key and value strings that the scheduler keeps with
each process, and each function here turns it into a `Dict` to read it,
so its costs grow with the number k of keys in the context, which is small in
practice. Costs are per call.

```geng
current : Task x (Dict String String)
```

The context the running task has: everything every `with` around it
added, an inner one's key replacing an outer one's.

It costs O(k log k) for k keys: it builds a `Dict` from the context's entries.

```geng
get : String -> Task x (Maybe String)
```

One key of the context, if something around the running task set it.

It costs O(k log k) for k keys, since it builds the whole context as a `Dict`
before the lookup, so read `current` once where a task asks for several keys.

## Setting

```geng
with : Dict String String -> Task x a -> Task x a
```

Run a task with these keys added to the context, and every task it starts
with them too. A key already there is replaced for this task only.

It costs O(k log k + f log (k + f)) for k keys in the context and f in
`fields`: it builds the context as a `Dict`, unions `fields` into it and turns
it back into an array, which the task then runs under.

- ownership: may keep a value of type x twice
- ownership: may keep a value of type a twice
