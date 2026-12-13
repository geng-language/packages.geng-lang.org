## Os.Random  (os 0.1.0)

Builds for native only, because it names Os.Internal.Row, Os.Path.

Random bytes from the system's secure generator, for keys and nonces:
`getrandom(2)` on Linux and `rand_s` on Windows, which asks the generator
`BCryptGenRandom` does. `core`'s `Random.seedFromEntropy` takes eight such
bytes to seed a generator that is not secure; these are each the system's own.

```geng
bytes : Int -> Task Error Bytes
```

`n` bytes, none when `n` is not above 0.
