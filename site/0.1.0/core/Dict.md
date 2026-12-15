## Dict  (core 0.1.0)

Builds for every target.

A dictionary mapping unique keys to values. The keys can be any type with
an `Ord` instance. This includes `Int`, `Float`, `Char` and `String`.

Getting, setting and removing a key take _O(log n)_ time; `count` and the
functions that look at every entry take _O(n)_, and each function says what it
costs.


## Costs

Costs are per call, and they are counted in comparisons of keys, which is what
they are for a key whose `compare` costs O(1); a key whose comparison reads its
value multiplies each O(log n) below by what one comparison costs. A dictionary
is a red-black tree of records, `{ color, key, value, left, right }`, with no
stored size, and it is the same Geng code on every target, so each cost here is
the same on all three. A loop that threads one dictionary through `set`,
`update`, `updateWithDefault` or `remove` and keeps no older version writes the
tree in place on JavaScript and natively, which changes the constant and
not the growth; on the BEAM each change copies its path. Two different `String`
keys on JavaScript are both scanned whole for a surrogate before they are
ordered, unless both are Latin-1, where natively and on the BEAM a comparison
reads only their common prefix.

```geng
type Dict k v
```

A dictionary of keys and values. So a `Dict String User` is a dictionary
that lets you look up a `String` (such as user names) and find the associated
`User`.

    import Dict exposing ( Dict )

    users : Dict String User
    users =
        Dict.empty
            |> Dict.set "Alice" (makeUser "Alice" 28 1.65)
            |> Dict.set "Bob" (makeUser "Bob" 19 1.82)
            |> Dict.set "Chuck" (makeUser "Chuck" 33 1.75)

    type alias User =
        { name : String
        , age : Int
        , height : Float
        }

    makeUser : String -> Int -> Float -> User
    makeUser name age height =
        { name = name
        , age = age
        , height = height
        }

- instance: (Eq k, Eq v) => Eq (Dict k v) (Equal when the two hold the same keys with equal values, however they were
built: two dictionaries that had the same entries inserted in different
orders are equal.)
- instance: (Inspect k, Inspect v) => Inspect (Dict k v) (`Dict { "a" = 1, "b" = 2 }`: the entries in key order, each key
rendered by its own instance.)

```geng
empty : Dict k v
```

Create an empty dictionary.

It costs O(1).

```geng
singleton : Ord k => k -> v -> Dict k v
```

Create a dictionary with one key-value pair.

It costs O(1).

- ownership: takes `key`
- ownership: takes `value`

```geng
set : Ord k => k -> v -> Dict k v -> Dict k v
```

Sets a value for a given key. Existing values will be replaced.
If the key isn't already registered, the key-value pair will be inserted.

It costs O(log n) comparisons of keys and allocates a new path of O(log n)
nodes, which a loop that keeps no older version writes in place instead on
JavaScript and natively.

- ownership: takes `setKey`
- ownership: takes `setValue`
- ownership: takes `dict`

```geng
update : Ord k => k -> (Maybe v -> Maybe v) -> Dict k v -> Dict k v
```

Update the value of a dictionary for a specific key with a given function.

It costs one descent, O(log n) comparisons of keys, and a second descent when
`alter` answers `Nothing` for a key that is present, to remove it.

- ownership: takes `targetKey`
- ownership: takes `dictionary`

```geng
updateWithDefault : Ord k => k -> v -> (v -> v) -> Dict k v -> Dict k v
```

Same as [update](#update) but if the key doesn't exist in the dictionary, a default value
is passed to the provided update function instead of a `Maybe`.

It costs one descent, O(log n) comparisons of keys, as `update` does.

- ownership: takes `targetKey`
- ownership: takes `defaultValue`
- ownership: takes `dictionary`

```geng
remove : Ord k => k -> Dict k v -> Dict k v
```

Remove a key-value pair from a dictionary. If the key is not found,
no changes are made.

It costs O(log n), up to two comparisons of keys at each level, and it rebuilds
the path even when the key is absent.

- ownership: takes `key`
- ownership: takes `dict`

## Query

```geng
isEmpty : Dict k v -> Bool
```

Determine if a dictionary is empty.

    isEmpty empty == True

It costs O(1).

```geng
count : Dict k v -> Int
```

Determine the number of key-value pairs in the dictionary.

It costs O(n), since a dictionary does not store its size: it walks every
entry, so ask `isEmpty` to know whether there are any, and keep a count beside
the dictionary when a loop needs one.

```geng
get : Ord k => k -> Dict k v -> Maybe v
```

Get the value associated with a key. If the key is not found, return
`Nothing`. This is useful when you are not sure if a key will be in the
dictionary.

    animals = Dict.empty |> Dict.set "Tom" Cat |> Dict.set "Jerry" Mouse

    get "Tom"   animals == Just Cat
    get "Jerry" animals == Just Mouse
    get "Spike" animals == Nothing

It costs O(log n) comparisons of keys, and at `String` keys on JavaScript each
comparison of two different keys scans both whole strings unless both are
Latin-1.

- ownership: takes `targetKey`
- ownership: takes `dict`

```geng
member : Ord k => k -> Dict k v -> Bool
```

Determine if a key is in a dictionary.

It costs O(log n) comparisons of keys, as `get` does.

- ownership: takes `key`
- ownership: takes `dict`

```geng
first : Dict k v -> Maybe { key : k, value : v }
```

Retrieve the first, or lowest, key-value pair.

It costs O(log n): it walks down the left edge of the tree.

- ownership: takes `dict`

```geng
last : Dict k v -> Maybe { key : k, value : v }
```

Retrieve the last, or highest, key-value pair.

It costs O(log n): it walks down the right edge of the tree.

- ownership: takes `dict`

```geng
findFirst : (k -> v -> Bool) -> Dict k v -> Maybe { key : k, value : v }
```

Find the first key-value pair that passes the test.

It costs one call of the test for each pair from the lowest key up to the first
that passes, O(n) when none does.

- ownership: may call `fn` more than once
- ownership: takes `dict`
- ownership: lends `fn` its 1st argument to look at
- ownership: lends `fn` its 2nd argument to look at

```geng
findLast : (k -> v -> Bool) -> Dict k v -> Maybe { key : k, value : v }
```

Find the last key-value pair that passes the test.

It costs one call of the test for each pair from the highest key down to the
first that passes, O(n) when none does.

- ownership: may call `fn` more than once
- ownership: takes `dict`
- ownership: lends `fn` its 1st argument to look at
- ownership: lends `fn` its 2nd argument to look at

```geng
any : (k -> v -> Bool) -> Dict k v -> Bool
```

Checks if any key-value pair in the dictionary passes the test.

It costs one call of the test for each pair up to the first that passes, O(n)
when none does.

- ownership: may call `fn` more than once
- ownership: takes `dict`
- ownership: lends `fn` its 1st argument to look at
- ownership: lends `fn` its 2nd argument to look at

```geng
all : (k -> v -> Bool) -> Dict k v -> Bool
```

Checks if all key-value pairs in the dictionary passes the test.

It costs one call of the test for each pair up to the first that fails, O(n)
when all pass.

- ownership: may call `fn` more than once
- ownership: takes `dict`
- ownership: lends `fn` its 1st argument to look at
- ownership: lends `fn` its 2nd argument to look at

## Arrays

```geng
keys : Dict k v -> Array k
```

Get all of the keys in a dictionary, sorted from lowest to highest.

    keys (Dict.empty |> Dict.set 0 "Alice" |> Dict.set 1 "Bob") == [ 0, 1 ]

It costs O(n): one walk of the tree into an `Array.Builder`.

- ownership: takes `dict`

```geng
values : Dict k v -> Array v
```

Get all of the values in a dictionary, in the order of their keys.

    values (Dict.empty |> Dict.set 0 "Alice" |> Dict.set 1 "Bob") == [ "Alice", "Bob" ]

It costs O(n): one walk of the tree into an `Array.Builder`.

- ownership: takes `dict`

## Transform

```geng
map : (k -> a -> b) -> Dict k a -> Dict k b
```

Apply a function to all values in a dictionary.

It costs O(n) calls of the function, and it keeps the tree's shape, comparing
no keys.

- ownership: may call `func` more than once
- ownership: takes `dict`
- ownership: lends `func` its 1st argument to look at

```geng
foldl : (k -> v -> b -> b) -> b -> Dict k v -> b
```

Fold over the key-value pairs in a dictionary from lowest key to highest key.

    import Dict exposing (Dict)

    getAges : Dict String User -> Array String
    getAges users =
        Dict.foldl addAge [] users

    addAge : String -> User -> Array String -> Array String
    addAge _ user ages =
        user.age :: ages

    -- getAges users == [33,19,28]

It costs O(n) calls of the function, from the lowest key to the highest.

- ownership: may call `func` more than once
- ownership: takes `acc`
- ownership: takes `dict`

```geng
foldr : (k -> v -> b -> b) -> b -> Dict k v -> b
```

Fold over the key-value pairs in a dictionary from highest key to lowest key.

    import Dict exposing (Dict)

    getAges : Dict String User -> Array String
    getAges users =
        Dict.foldr addAge [] users

    addAge : String -> User -> Array String -> Array String
    addAge _ user ages =
        user.age :: ages

    -- getAges users == [28,19,33]

It costs O(n) calls of the function, from the highest key to the lowest.

- ownership: may call `func` more than once
- ownership: takes `acc`
- ownership: takes `t`

```geng
keepIf : Ord k => (k -> v -> Bool) -> Dict k v -> Dict k v
```

Keep only the key-value pairs that pass the given test.

It costs O(n log n): it sets each pair that passes into a new tree, though the
pairs arrive in order.

- ownership: may call `isGood` more than once
- ownership: takes `dict`
- ownership: lends `isGood` its 1st argument to look at
- ownership: lends `isGood` its 2nd argument to look at

```geng
mapAndKeepJust : Ord k => (k -> v -> Maybe x) -> Dict k v -> Dict k x
```

Remove unwanted results of a map operation.

It costs O(n log n): it sets each `Just` into a new tree, though the pairs
arrive in order.

- ownership: may call `toMaybe` more than once
- ownership: takes `dict`
- ownership: lends `toMaybe` its 1st argument to look at

```geng
partition : Ord k => (k -> v -> Bool) -> Dict k v -> { trues : Dict k v, falses : Dict k v }
```

Partition a dictionary according to some test. The first dictionary
contains all key-value pairs which passed the test, and the second contains
the pairs that did not.

It costs O(n log n): it sets each pair into one of two new trees, though the
pairs arrive in order.

- ownership: keeps `isGood` after it returns
- ownership: may call `isGood` more than once
- ownership: takes `dict`
- ownership: lends `isGood` its 1st argument to look at
- ownership: lends `isGood` its 2nd argument to look at

## Combine

```geng
union : Ord k => Dict k v -> Dict k v -> Dict k v
```

Combine two dictionaries. If there is a collision, preference is given
to the first dictionary.

Each pair of the first dictionary is set into the second, so the union costs
the size of the first.

It costs O(m log (m + n)) for a first dictionary of m pairs, since each of them
is set into the second, so put the smaller first when the other is the one that
grows.

- ownership: takes `t1`
- ownership: takes `t2`

```geng
intersect : Ord k => Dict k v -> Dict k v -> Dict k v
```

Keep a key-value pair when its key appears in the second dictionary.
Preference is given to values in the first dictionary.

It costs O(m log n) for a first dictionary of m pairs and a second of n, one
lookup in the second for each of the first's keys, and O(k log k) to build the
k pairs it keeps.

- ownership: takes `t1`
- ownership: takes `t2`

```geng
diff : Ord k => Dict k a -> Dict k b -> Dict k a
```

Keep a key-value pair when its key does not appear in the second dictionary.

It costs the smaller of the two dictionaries: a small one less a big one
keeps the small one's keys that the big one lacks, and a big one less a small
one removes the small one's keys.

It costs O(s log l) for a smaller dictionary of s pairs and a larger of l,
whichever is first: it compares the two sizes in O(s), and then keeps the
first's keys that the second lacks, or removes the second's keys from the
first.

- ownership: takes `t1`
- ownership: takes `t2`

```geng
merge : Ord k => (k -> a -> result -> result) -> (k -> a -> b -> result -> result) -> (k -> b -> result -> result) -> Dict k a -> Dict k b -> result -> result
```

The most general way of combining two dictionaries. You provide three
accumulators for when a given key appears:

1.  Only in the left dictionary.
2.  In both dictionaries.
3.  Only in the right dictionary.
    You then traverse all the keys from lowest to highest, building up whatever
    you want.

It costs O(n + m) comparisons of keys and calls of the three functions, walking
both dictionaries once in key order after copying the left one's pairs into an
array, each step through which costs O(log₃₂ n) on the BEAM.

- ownership: keeps `leftStep` after it returns
- ownership: may call `leftStep` more than once
- ownership: keeps `bothStep` after it returns
- ownership: may call `bothStep` more than once
- ownership: keeps `rightStep` after it returns
- ownership: may call `rightStep` more than once
- ownership: takes `leftDict`
- ownership: takes `rightDict`
- ownership: takes `initialResult`
- ownership: lends `leftStep` its 1st argument to look at
- ownership: lends `leftStep` its 2nd argument to look at
- ownership: lends `bothStep` its 1st argument to look at
- ownership: lends `bothStep` its 2nd argument to look at
- ownership: lends `rightStep` its 1st argument to look at

## Kernel

```geng
fromStringPairs : Array { key : String, value : v } -> Dict String v
```

Build a `Dict String v` from an array of pairs.

This exists for kernel code and there is no reason to reach for it: `Array.foldl`
and `set` say the same thing and read better.

It costs O(n log n) comparisons of strings, one `set` for each pair.

- ownership: may keep a value of type v twice
