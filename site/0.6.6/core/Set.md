## Set  (core 7.4.2)

Builds for every target.

A set of unique values. The values can be any type with an `Ord`
instance. This includes `Int`, `Float`, `Char`, `String`, and arrays of
ordered values.

Getting, setting and removing a value take _O(log n)_ time; `count` and the
functions that look at every entry take _O(n)_, and each function says what it
costs.


## Costs

A set is a `Dict` whose values are `{}`, so each cost here is `Dict`'s: a
red-black tree with no stored size, the same Geng code on every target, and
in-place writes on JavaScript and natively for a loop of `set` or `remove` that
keeps no older version. Costs are per call, counted in comparisons of members,
which a `String` member on JavaScript makes dearer as `Dict` describes. `==` on
two sets builds both as arrays before it compares anything, O(n + m), where
`Dict`'s `==` compares the sizes first.

```geng
type Set t
```

Represents a set of unique values. So `(Set Int)` is a set of integers and
`(Set String)` is a set of strings.

- instance: Eq a => Eq (Set a) (Equal when the two hold the same members, however they were built.)
- instance: Inspect a => Inspect (Set a) (`Set [1, 2]`: the members in order.)

```geng
empty : Set a
```

Create an empty set.

It costs O(1).

```geng
singleton : Ord a => a -> Set a
```

Create a set with one value.

It costs O(1).

- ownership: takes `key`

```geng
set : Ord a => a -> Set a -> Set a
```

Set a value into a set.

It costs O(log n) comparisons of members and allocates a new path of O(log n)
nodes.

- ownership: takes `key`
- ownership: takes its 2nd argument

```geng
remove : Ord a => a -> Set a -> Set a
```

Remove a value from a set. If the value is not found, no changes are made.

It costs O(log n), up to two comparisons of members at each level, and it
rebuilds the path even when the member is absent.

- ownership: takes `key`
- ownership: takes its 2nd argument

```geng
toggle : Ord a => a -> Set a -> Set a
```

Toggle a value in a set. If the value isn't in the set, it is added. If the
value is in the set, it is removed.

It costs two descents, O(log n) comparisons each: a lookup, and then a `set` or
a `remove`.

- ownership: takes `key`
- ownership: takes its 2nd argument

## Query

```geng
isEmpty : Set a -> Bool
```

Determine if a set is empty.

It costs O(1).

```geng
member : Ord a => a -> Set a -> Bool
```

Determine if a value is in a set.

It costs O(log n) comparisons of members.

- ownership: takes `key`
- ownership: takes its 2nd argument

```geng
count : Set a -> Int
```

Determine the number of elements in a set.

It costs O(n), since a set does not store its size: it walks every member, so
ask `isEmpty` to know whether there are any, and keep a count beside the set
when a loop needs one.

```geng
first : Set a -> Maybe a
```

Get the first element of the set.

It costs O(log n): it walks down the left edge of the tree.

- ownership: takes its 1st argument

```geng
last : Set a -> Maybe a
```

Get the last element of the set.

It costs O(log n): it walks down the right edge of the tree.

- ownership: takes its 1st argument

```geng
findFirst : (a -> Bool) -> Set a -> Maybe a
```

Find the first value that passes the test.

It costs one call of the test for each member from the lowest up to the first
that passes, O(n) when none does.

- ownership: may call `fn` more than once
- ownership: takes its 2nd argument
- ownership: lends `fn` its 1st argument to look at

```geng
findLast : (a -> Bool) -> Set a -> Maybe a
```

Find the last value that passes the test.

It costs one call of the test for each member from the highest down to the
first that passes, O(n) when none does.

- ownership: may call `fn` more than once
- ownership: takes its 2nd argument
- ownership: lends `fn` its 1st argument to look at

```geng
any : (a -> Bool) -> Set a -> Bool
```

Checks if any value in the set passes the test.

It costs one call of the test for each member up to the first that passes, O(n)
when none does.

- ownership: may call `fn` more than once
- ownership: takes its 2nd argument
- ownership: lends `fn` its 1st argument to look at

```geng
all : (a -> Bool) -> Set a -> Bool
```

Checks if all values in the set passes the test.

It costs one call of the test for each member up to the first that fails, O(n)
when all pass.

- ownership: may call `fn` more than once
- ownership: takes its 2nd argument
- ownership: lends `fn` its 1st argument to look at

## Combine

```geng
union : Ord a => Set a -> Set a -> Set a
```

Get the union of two sets. Keep all values.

Each value of the first set is inserted into the second, so the union costs
the size of the first: when one set is small and the other grows, as a set of
everything seen so far does, put the small one first.

It costs O(m log (m + n)) for a first set of m members, since each of them is
set into the second, so put the smaller first when the other is the one that
grows.

- ownership: takes its 1st argument
- ownership: takes its 2nd argument

```geng
intersect : Ord a => Set a -> Set a -> Set a
```

Get the intersection of two sets. Keeps values that appear in both sets.

It costs O(m log n) for a first set of m members and a second of n, one lookup
in the second for each of the first's members, and O(k log k) to build the k it
keeps.

- ownership: takes its 1st argument
- ownership: takes its 2nd argument

```geng
diff : Ord a => Set a -> Set a -> Set a
```

Get the difference between the first set and the second. Keeps values
that do not appear in the second set.

It costs O(s log l) for a smaller set of s members and a larger of l, whichever
is first: it compares the two sizes in O(s), and then keeps the first's members
that the second lacks, or removes the second's members from the first.

- ownership: takes its 1st argument
- ownership: takes its 2nd argument

## Arrays

```geng
toArray : Set a -> Array a
```

Convert a set into an array, sorted from lowest to highest.

It costs O(n): one walk of the tree into an `Array.Builder`.

- ownership: takes its 1st argument

```geng
fromArray : Ord a => Array a -> Set a
```

Convert an array into a set, removing any duplicates.

It costs O(n log n): one `set` for each element, even when the array is already
sorted.

## Transform

```geng
map : Ord b => (a -> b) -> Set a -> Set b
```

Map a function onto a set, creating a new set with no duplicates.

It costs O(n log n): one call of the function and one `set` into a new tree for
each member.

- ownership: may call `func` more than once
- ownership: takes `coll`

```geng
foldl : (a -> b -> b) -> b -> Set a -> b
```

Fold over the values in a set, in order from lowest to highest.

It costs O(n) calls of the function, from the lowest member to the highest.

- ownership: may call `func` more than once
- ownership: takes `initialState`
- ownership: takes its 3rd argument

```geng
foldr : (a -> b -> b) -> b -> Set a -> b
```

Fold over the values in a set, in order from highest to lowest.

It costs O(n) calls of the function, from the highest member to the lowest.

- ownership: may call `func` more than once
- ownership: takes `initialState`
- ownership: takes its 3rd argument

```geng
keepIf : Ord a => (a -> Bool) -> Set a -> Set a
```

Only keep elements that pass the given test.

    import Set exposing (Set)

    numbers : Set Int
    numbers =
        Set.fromArray [ -2, -1, 0, 1, 2 ]

    positives : Set Int
    positives =
        Set.keepIf (\x -> x > 0) numbers

    -- positives == Set.fromArray [1,2]

It costs O(n log n): it sets each member that passes into a new tree, though
the members arrive in order.

- ownership: may call `isGood` more than once
- ownership: takes its 2nd argument
- ownership: lends `isGood` its 1st argument to look at

```geng
mapAndKeepJust : Ord b => (a -> Maybe b) -> Set a -> Set b
```

Remove unwanted results of a map operation.
    
    import Set

    strings : Set String
    strings =
        Set.fromArray [ "3", "not a number", "-5" ]

    numbers : Set Int
    numbers =
        Set.mapAndKeepJust String.toInt strings

    -- numbers == Set.fromArray [ 3, -5 ]

It costs O(n log n): one call of the function and one `set` into a new tree for
each `Just`.

- ownership: may call `toMaybe` more than once
- ownership: takes `coll`

```geng
partition : Ord a => (a -> Bool) -> Set a -> { trues : Set a, falses : Set a }
```

Create two new sets. The first contains all the elements that passed the
given test, and the second contains all the elements that did not.

It costs O(n log n): it sets each member into one of two new trees, though the
members arrive in order.

- ownership: keeps `isGood` after it returns
- ownership: may call `isGood` more than once
- ownership: takes its 2nd argument
- ownership: lends `isGood` its 1st argument to look at
