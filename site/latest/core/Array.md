## Array  (core 0.1.0)

Builds for every target.

You can create an `Array` using the `[1, 2, 3]` syntax. This module has a bunch of
functions to help you work with them.

## Costs

On JavaScript and natively an array is a flat block of its elements, or a view
into a buffer with room at either end: a push or `++` writes in place onto the
latest version of a buffer, the one that ends where the buffer's written
elements end (or starts where they start), a slice is a view while it keeps at
least a quarter of the buffer it would hold alive, and `set`, and `insert` and
`remove` away from the ends, copy the whole array. On the BEAM an array is a
tuple, read in O(1), until it is at least 64 long and has been grown, sliced or
set, and it is then a persistent 32-way tree, whose reads and writes cost
O(log₃₂ n), at most about five steps, and whose older versions are as cheap to
change as the latest. Making a long tuple a tree costs O(n) once, and an array
that comes out of a whole-array function such as `map`, `keepIf` or `sort`, or
out of `Array.Builder.toArray`, is a tuple again. So a traversal stated as O(n)
below takes O(n log₃₂ n) on the BEAM when the array is a tree. Each cost is per
call, n being the array's length.

```geng
type Array a
```

An Array is an ordered collection of elements.

- instance: Appendable (Array a) (`a ++ b` is the elements of `a` followed by those of `b`.)
- instance: Eq a => Eq (Array a) (Equal when the two arrays have the same length and equal elements at every
index.)
- instance: Ord a => Ord (Array a) (Lexicographic order: the first index where the elements differ decides, and
an array that is a prefix of another is less than it.)

```geng
singleton : a -> Array a
```

Create an array containing a single value.

It costs O(1).

- refinement: the result `r`: Array.length r == 1
- ownership: takes `a`

```geng
initialize : Int -> Int -> (Int -> a) -> Array a
```

Create an array of `n` elements, containing the elements
resulting from calling `fn` with `offset + index`.

    initialize 3 5 identity == [ 5, 6, 7 ]

In the above example, we create an array containing 3 integers
starting at 5.

It costs O(n), calling the function n times, and on JavaScript and natively
allocates the array once.

`offset + index` wraps as `Int` does, so `fn` is promised that its index is
from `offset` up to `offset + n` only when the last, `offset + n - 1`, is
an `Int`, which it is whenever `offset` is 0.

- refinement: argument 1 is `n`
- refinement: argument 2 is `offset`
- refinement: argument 3, argument 1 `i`: 2147483647 - n < offset - 1 || (offset <= i && i < offset + n)
- refinement: the result `r`: (n < 1 && Array.length r == 0) || (1 <= n && Array.length r == n)
- ownership: keeps `fn` after it returns
- ownership: may call `fn` more than once

```geng
repeat : Int -> a -> Array a
```

Create an array with `n` copies of a value:

    repeat 5 3 == [ 3, 3, 3, 3, 3 ]

It costs O(n), one write of the value into each element on JavaScript and
natively.

- refinement: argument 1 is `n`
- refinement: the result `r`: (n < 1 && Array.length r == 0) || (1 <= n && Array.length r == n)
- ownership: takes `val`
- ownership: may keep a value of type a twice

```geng
range : Int -> Int -> Array Int
```

Create an array of numbers, every element increasing by one. You give the lowest and highest number that should be in the array.

    range 3 6 == [3, 4, 5, 6]
    range 3 3 == [3]
    range 6 3 == []

An array holds at most 2^31 − 1 elements. A range of more, such as
`range 0 2147483647`, ends the program with a message naming the limit, as
running out of memory would; [`rangeChecked`](#rangeChecked) answers `Nothing`
instead.

It costs O(n) in the number of elements it makes.

- refinement: argument 1 is `from`
- refinement: argument 2 is `to`
- refinement: the result `r`: (to < from && Array.length r == 0) || (from <= to && to - from < 2147483647 && Array.length r == to - from + 1) || 2147483647 <= to - from

```geng
rangeChecked : Int -> Int -> Maybe (Array Int)
```

[`range`](#range), or `Nothing` where the range is longer than an array can
be, 2^31 − 1 elements.

    rangeChecked 3 6 == Just [3, 4, 5, 6]
    rangeChecked 0 2147483647 == Nothing

- refinement: argument 1 is `from`
- refinement: argument 2 is `to`
- refinement: the result, each element `r`: (to < from && Array.length r == 0) || (from <= to && Array.length r == to - from + 1)

## Transform

```geng
map : (a -> b) -> Array a -> Array b
```

Apply a function on every element in an array.

    map negate [ 1, 4, 9 ] == [ -1, -4, -9 ]

So `map func [ a, b, c ]` is the same as `[ func a, func b, func c ]`

It costs O(n).

- refinement: argument 2 is `array`
- refinement: the result `r`: Array.length r == Array.length array
- ownership: may call `fn` more than once
- ownership: lends `fn` its 1st argument to look at

```geng
indexedMap : (Int -> a -> b) -> Array a -> Array b
```

Same as `map` but the function is also applied to the index of each element.

    indexedMap (\idx val -> [idx, val]) [ 3, 3, 3 ] == [ [ 0, 3 ], [ 1, 3 ], [ 2, 3 ] ]

It costs O(n).

- refinement: argument 1, argument 1 `i`: 0 <= i && i < Array.length array
- refinement: argument 2 is `array`
- refinement: the result `r`: Array.length r == Array.length array
- ownership: may call `fn` more than once
- ownership: lends `fn` its 2nd argument to look at

```geng
foldl : (a -> b -> b) -> b -> Array a -> b
```

Reduce the array from the left.

    foldl (+) 0 [ 1, 2, 3 ] == 6

So `foldl step state [ 1, 2, 3 ]` is like saying:

    state
        |> step 1
        |> step 2
        |> step 3

It costs O(n).

- ownership: may call `fn` more than once
- ownership: takes `acc`
- ownership: lends `fn` its 1st argument to look at

```geng
foldr : (a -> b -> b) -> b -> Array a -> b
```

Reduce the array from the right. Same as `foldl` but
the execution order is reversed.

It costs O(n).

- ownership: may call `fn` more than once
- ownership: takes `acc`
- ownership: lends `fn` its 1st argument to look at

```geng
indexedFoldl : (Int -> a -> b -> b) -> b -> Array a -> b
```

Reduce the array from the left. The reducing function is 
passed the index of the current value.

    indexedFoldl (\idx val sum -> idx + val + sum) 0 [ 1, 2, 3 ] == 9

It costs O(n).

- refinement: argument 1, argument 1 `i`: 0 <= i && i < Array.length array
- refinement: argument 3 is `array`
- ownership: may call `fn` more than once
- ownership: takes `acc`
- ownership: lends `fn` its 2nd argument to look at

```geng
indexedFoldr : (Int -> a -> b -> b) -> b -> Array a -> b
```

Reduce the array from the right. The reducing function
is passed the index of the current value. Same as `indexedFoldl`
but the execution order is reversed.

It costs O(n).

- refinement: argument 1, argument 1 `i`: 0 <= i && i < Array.length array
- refinement: argument 3 is `array`
- ownership: may call `fn` more than once
- ownership: takes `acc`
- ownership: lends `fn` its 2nd argument to look at

```geng
keepIf : (a -> Bool) -> Array a -> Array a
```

Keep values that pass the test: no more than the array has, as its
result refinement says.

    keepIf (\n -> n < 3) [ 1, 2, 3, 4 ] == [ 1, 2 ]

It costs O(n).

- refinement: argument 2 is `array`
- refinement: the result `r`: Array.length r <= Array.length array
- ownership: may call `fn` more than once
- ownership: may keep a value of type a twice
- ownership: lends `fn` its 1st argument to look at

```geng
indexedKeepIf : (Int -> a -> Bool) -> Array a -> Array a
```

Same as `keepIf` but the test is also applied to the index of each element.

    indexedKeepIf (\idx val -> idx + val > 4) [ 1, 2, 3, 4 ] == [ 3, 4 ]

It costs O(n).

- refinement: argument 1, argument 1 `i`: 0 <= i && i < Array.length array
- refinement: argument 2 is `array`
- refinement: the result `r`: Array.length r <= Array.length array
- ownership: may call `fn` more than once
- ownership: may keep a value of type a twice
- ownership: lends `fn` its 2nd argument to look at

```geng
mapAndKeepJust : (a -> Maybe b) -> Array a -> Array b
```

Remove unwanted results of a map operation.

    mapAndKeepJust String.toInt [ "3", "not a number", "-5" ] == [ 3, -5 ]
    mapAndKeepJust identity [ Just 1, Nothing ] == [ 1 ]

It costs O(n).

- ownership: may call `mapper` more than once
- ownership: lends `mapper` its 1st argument to look at

```geng
reverse : Array a -> Array a
```

Reverse an array.

    reverse [ 1, 2, 3 ] == [ 3, 2, 1 ]

It costs O(n).

- refinement: argument 1 is `array`
- refinement: the result `r`: Array.length r == Array.length array
- ownership: may keep a value of type a twice

## Query

```geng
isEmpty : Array a -> Bool
```

Check if an array is empty.

    isEmpty [] == True
    isEmpty [ 1, 2, 3 ] == False

It costs O(1).

- refinement: argument 1 is `array`
- refinement: the result `empty`: empty == (Array.length array == 0)

```geng
length : Array a -> Int
```

Return the length of an array.

    length [ 1, 2, 3 ] == 3

It costs O(1).

```geng
get : Int -> Array a -> Maybe a
```

Retrieve the element at a given index, or `Nothing` if the index is out of bounds.
A negative index looks up an element in reverse from the end of the array.

    get 1 [ 1, 2, 3 ] == Just 2
    get 10 [ 1, 2, 3 ] == Nothing
    get -1 [ 1, 2, 3 ] == Just 3

It costs O(1), and O(log n) on the BEAM when the array is a tree.

- refinement: argument 1 is `index`
- refinement: argument 2 is `array`
- refinement: the result `r`: Maybe.isJust r == (index < Array.length array && 0 <= index + Array.length array)
- ownership: answers a borrow of `array`

```geng
getProven : Int -> Array a -> a
```

Retrieve the element at an index that is inside the array.

    getProven 1 [ 1, 2, 3 ] == 2

The index is refined: a program is built only when every call is shown to give
an index from 0 up to the array's length, and one where that cannot be shown is
refused, with the reason. Use it where a test the program makes anyway keeps
the index in range, as `i < Array.length array` does in a loop that counts up
from 0; elsewhere [`get`](#get) answers `Nothing` outside the array. A
negative index is not counted from the end, as it is by `get`.

It costs O(1), and O(log n) on the BEAM when the array is a tree, with no test
of the index.

- refinement: argument 1 `i`: 0 <= i && i < Array.length array
- refinement: argument 2 is `array`
- ownership: answers a borrow of `array`

```geng
first : Array a -> Maybe a
```

Retrieve the first element of the array, if it exists.

    first [ 1, 2, 3 ] == Just 1

It costs O(1), and O(log n) on the BEAM when the array is a tree.

- refinement: argument 1 is `array`
- refinement: the result `r`: Maybe.isJust r == (Array.length array > 0)
- ownership: answers a borrow of `array`

```geng
last : Array a -> Maybe a
```

Retrieve the last element of the array, if it exists.

    last [ 1, 2, 3 ] == Just 3

It costs O(1), and O(log n) on the BEAM when the array is a tree.

- refinement: argument 1 is `array`
- refinement: the result `r`: Maybe.isJust r == (Array.length array > 0)
- ownership: answers a borrow of `array`

```geng
findFirst : (a -> Bool) -> Array a -> Maybe { index : Int, value : a }
```

Find the first value that passes the test.

    findFirst (\n -> n > 0) [ -1, 0, 1, 2 ] == Just { index = 2, value = 1 }

It costs O(n), stopping at the first element that passes the test.

- ownership: may call `fn` more than once
- ownership: answers a borrow of `array`
- ownership: lends `fn` its 1st argument to look at

```geng
findIndex : (a -> Bool) -> Array a -> Int
```

The index of the first value that passes the test, or -1 when none
does: an index into the array when it is 0 or more, as its result
refinement says, so a read there needs no test of its own.

    findIndex (\n -> n > 0) [ -1, 0, 1, 2 ] == 2

    findIndex (\n -> n > 5) [ -1, 0, 1, 2 ] == -1

`max 0 (findIndex p array)` is an index of a nonempty array. It costs O(n),
stopping at the first element that passes the test.

- refinement: argument 2 is `array`
- refinement: the result `r`: -1 <= r && r < Array.length array
- ownership: may call `fn` more than once
- ownership: lends `fn` its 1st argument to look at

```geng
findLast : (a -> Bool) -> Array a -> Maybe { index : Int, value : a }
```

Find the last value that passes the test.

    findLast (\n -> n > 0) [ -1, 0, 1, 2 ] == Just { index = 3, value = 2 }

It costs O(n), stopping at the last element that passes the test.

- ownership: may call `fn` more than once
- ownership: answers a borrow of `array`
- ownership: lends `fn` its 1st argument to look at

```geng
member : Eq a => a -> Array a -> Bool
```

Figure out whether an array contains a value.

    member 9 [1,2,3,4] == False
    member 4 [1,2,3,4] == True

It costs O(n) comparisons, stopping at the first match.

- ownership: takes `value`

```geng
any : (a -> Bool) -> Array a -> Bool
```

Determine if any elements pass the test.

    any isEven [2,3] == True
    any isEven [1,3] == False
    any isEven [] == False

It costs O(n), stopping at the first element that passes the test.

- ownership: may call `fn` more than once
- ownership: lends `fn` its 1st argument to look at

```geng
all : (a -> Bool) -> Array a -> Bool
```

Determine if all elements pass the test.

    all isEven [2,4] == True
    all isEven [2,3] == False
    all isEven [] == True

It costs O(n), stopping at the first element that fails the test.

- ownership: may call `fn` more than once
- ownership: lends `fn` its 1st argument to look at

```geng
minimum : Ord a => Array a -> Maybe a
```

Find the minimum element in a non-empty array.

    minimum [3,2,1] == Just 1
    minimum []      == Nothing

It costs O(n) comparisons.

- refinement: argument 1 is `array`
- refinement: the result `r`: Maybe.isJust r == (Array.length array > 0)

```geng
maximum : Ord a => Array a -> Maybe a
```

Find the maximum element in a non-empty array.

    maximum [3,2,1] == Just 3
    maximum []      == Nothing

It costs O(n) comparisons.

- refinement: argument 1 is `array`
- refinement: the result `r`: Maybe.isJust r == (Array.length array > 0)

## Modify

```geng
set : Int -> a -> Array a -> Array a
```

Replace the element at the given index, or return the array unmodified if the index is out of bounds.
Passing a negative index means you want to replace an element counting backwards from the end of the array.

    set 1 10 [ 1, 2, 3 ] == [ 1, 10, 3 ]
    set 10 10 [ 1, 2, 3 ] == [ 1, 2, 3 ]
    set -1 10 [ 1, 2, 3 ] == [ 1, 2, 10 ]

It costs O(n) on JavaScript and natively, where it copies the array, and O(log
n) on the BEAM once the array is a tree, which the first set of a long array
makes it, at O(n). A loop that sets elements of the array it hands back to
itself, in its own body, keeping no older version, is written in place on
JavaScript and natively; to set many elements in a loop
whatever its shape, use [`Array.Builder.set`](Array-Builder#set).

- refinement: argument 3 is `array`
- refinement: the result `r`: Array.length r == Array.length array
- ownership: takes `value`
- ownership: takes `array`

```geng
setMany : Int -> Array a -> Array a -> Array a
```

This function works just like [set](#set) except it takes in an array of values to set, allowing you
to replace several values at once.

If the provided index is out of bounds, elements will be added at the beginning (negative index) or at the
end (positive index).

    setMany 1 [ 0, 0 ] [ 1, 2, 3, 4 ] == [ 1, 0, 0, 4 ]

It costs O(n + m) for m values, as [`splice`](#splice) does, rebuilding the
array around them; to set elements one at a time in a loop, use
[`Array.Builder.set`](Array-Builder#set).

- refinement: argument 2 is `values`
- refinement: argument 3 is `array`
- refinement: the result `r`: Array.length array <= Array.length r && Array.length r <= Array.length array + Array.length values
- ownership: takes `values`
- ownership: takes `array`
- ownership: may keep a value of type a twice

```geng
update : Int -> (a -> a) -> Array a -> Array a
```

Update a value at the given index using a function. If the index is out of bounds, nothing happens.

    update 1 (\n -> n + 1) [ 1, 2, 3 ] == [ 1, 3, 3 ]
    update 10 (\n -> n + 1) [ 1, 2, 3 ] == [ 1, 2, 3 ]

It costs what [`set`](#set) costs: O(n) on JavaScript and natively, where it
copies the array, and O(log n) on the BEAM once the array is a tree, and is
written in place in a loop as `set` is; to update many elements in a loop
whatever its shape, use [`Array.Builder.get`](Array-Builder#get) and
[`Array.Builder.set`](Array-Builder#set).

- refinement: argument 3 is `array`
- refinement: the result `r`: Array.length r == Array.length array
- ownership: takes `array`
- ownership: lends `fn` its 1st argument to look at

```geng
insert : Int -> a -> Array a -> Array a
```

Insert a new value into the array at the given index. The value already at the
given index, as well as all subsequent values, will be moved one space to the right.

Passing a negative index means you want to replace an element counting backwards from the end of the array.

If the provided index is out of bounds, the element will be added at the beginning (negative index) or at the
end (positive index).

    insert 1 0 [ 1, 2, 3 ] == [ 1, 0, 2, 3 ]

It costs O(n), copying the array, except at either end, where it is
[`pushFirst`](#pushFirst) or [`pushLast`](#pushLast) and costs what they do.

- refinement: argument 3 is `array`
- refinement: the result `r`: Array.length r == Array.length array + 1
- ownership: takes `value`
- ownership: takes `array`

```geng
insertMany : Int -> Array a -> Array a -> Array a
```

This function works just like [insert](#insert) but allows you to insert multiple
values at once.

    insertMany 1 [ 0, 0 ] [ 1, 2, 3 ] == [ 1, 0, 0, 2, 3 ]

It costs O(n + m) for m values, as [`splice`](#splice) does, and at either end
what `++` costs.

- ownership: takes `values`
- ownership: takes `array`
- ownership: may keep a value of type a twice

```geng
remove : Int -> Array a -> Array a
```

Remove an element from an array.

Passing a negative index means you want to replace an element counting backwards from the end of the array.

If the index is out of bounds, no element will be removed. An index of 0
or more inside the array leaves it one shorter, as its result refinement
says.

    remove 1 [ 1, 2, 3 ] == [ 1, 3 ]

It costs O(n), copying the array, except at either end, where it is a slice, as
in [`popFirst`](#popFirst) and [`popLast`](#popLast), and costs O(1) amortized
on JavaScript and natively and O(log n) on the BEAM, so draining an array from
one end is linear on every target.

- refinement: argument 1 is `index`
- refinement: argument 2 is `array`
- refinement: the result `r`: index < 0 || Array.length array <= index || Array.length r == Array.length array - 1
- ownership: takes `array`
- ownership: may keep a value of type a twice

```geng
removeMany : Int -> Int -> Array a -> Array a
```

This function works just like [remove](#remove), except it allows you to remove multiple elements at once.

The first argument is the index from where to remove elements from, the second argument is the number of elements
to remove.

    remove 0 2 [ 1, 2, 3 ] == [ 3 ]

It costs O(n), copying the array, except when the elements removed reach either
end, where it is a [`slice`](#slice) and costs what that does.

- refinement: argument 1 is `index`
- refinement: argument 2 is `toRemove`
- refinement: argument 3 is `array`
- refinement: the result `r`: index < 0 || toRemove < 0 || Array.length array - toRemove < index || Array.length r == Array.length array - toRemove
- ownership: takes `array`
- ownership: may keep a value of type a twice

```geng
pushFirst : a -> Array a -> Array a
```

Add a value to the start of the array.

    pushFirst 1 []          == [ 1 ]
    pushFirst 5 [ 1, 4, 9 ] == [ 5, 1, 4, 9 ]

It costs O(1) amortized on JavaScript and natively when the array is the latest
version of its buffer at the front, as in a loop that pushes onto what the step
before answered, and O(n) otherwise, where it copies; on the BEAM it costs
O(log n), onto any version.

- refinement: argument 2 is `array`
- refinement: the result `r`: Array.length r == Array.length array + 1
- ownership: takes `value`
- ownership: takes `array`

```geng
pushLast : a -> Array a -> Array a
```

Add a value to the end of the array.

    pushLast 1 []          == [ 1 ]
    pushLast 5 [ 1, 4, 9 ] == [ 1, 4, 9, 5 ]

It costs O(1) amortized on JavaScript and natively when the array is the latest
version of its buffer, as in a loop that pushes onto what the step before
answered, and O(n) otherwise, where it copies (pushing twice onto one array, or
onto what `popLast` answered); on the BEAM it costs O(log n), onto any version.

- refinement: argument 2 is `array`
- refinement: the result `r`: Array.length r == Array.length array + 1
- ownership: takes `value`
- ownership: takes `array`

```geng
splice : Int -> Int -> Array a -> Array a -> Array a
```

Allows you to perform multiple modifications in a single operation. Splice takes an index
as its first argument. This marks the point where modifications will be performed. The
second argument is the number of elements to remove. The third argument is the elements that
will be inserted. The argument order represents the order of modifications. Elements will be
removed before new elements are inserted.

Passing a negative index means you want to replace an element counting backwards from the end of the array.

If the index is out of bounds no elements will be removed, but elements will be added at the
beginning (negative index) or at the end (positive index).


    splice 2 0 [ 0 ] [ 1, 2, 3 ] == [ 1, 2, 0, 3 ]
    splice 2 1 [ 0 ] [ 1, 2, 3 ] == [ 1, 2, 0 ]
    splice 2 1 [] [ 1, 2, 3 ] == [ 1, 2 ]

It costs O(n + m) for m values, rebuilding the array around them, and at either
end it costs what `++` costs when it removes nothing and what [`slice`](#slice)
costs when it inserts nothing.

- refinement: argument 2 is `toRemove`
- refinement: argument 3 is `values`
- refinement: argument 4 is `array`
- refinement: the result `r`: Array.length r <= Array.length array + Array.length values && (Array.length values < toRemove || Array.length array <= Array.length r)
- ownership: takes `values`
- ownership: takes `array`
- ownership: may keep a value of type a twice

## Combine

```geng
prepend : Array a -> Array a -> Array a
```

Combine two arrays so that the first array becomes the prefix,
and the second array becomes the postfix of the resulting array.

    prepend [ 1, 2, 3 ] [ 4, 5, 6 ] == [ 1, 2, 3, 4, 5, 6 ] 

You can also use the `++` operator for this purpose.

    [ 1, 2, 3 ] ++ [ 4, 5, 6 ] == [ 1, 2, 3, 4, 5, 6 ]

It costs O(n + m) where it copies both arrays into a new buffer, and on
JavaScript and natively only the length of the side it writes when the other is
the latest version of its buffer at that end, so `acc ++ chunk` in a loop is
linear; on the BEAM it joins two tuples of comparable length in O(n + m), and
otherwise pushes the shorter array's k elements onto the longer, O(k log n).

- refinement: argument 1 is `left`
- refinement: argument 2 is `right`
- refinement: the result `r`: Array.length r == Array.length left + Array.length right
- ownership: takes `left`
- ownership: takes `right`

```geng
append : Array a -> Array a -> Array a
```

Combine two arrays so that the first array becomes the postfix,
and the second array becomes the prefix of the resulting array.

    append [ 1, 2, 3 ] [ 4, 5, 6 ] == [ 4, 5, 6, 1, 2, 3 ]
    
It costs what [`prepend`](#prepend) costs, with its arguments the other way
round.

- refinement: argument 1 is `fst`
- refinement: argument 2 is `second`
- refinement: the result `r`: Array.length r == Array.length fst + Array.length second
- ownership: takes `fst`
- ownership: takes `second`

```geng
flatten : Array (Array a) -> Array a
```

Combine a bunch of arrays into a single array.

    flatten [ [ 1 ], [ 2 ], [ 4, 5 ] ] == [ 1, 2, 4, 5 ]

It costs O(n) in the total length of the arrays, plus one step for each array,
which on JavaScript and natively copies the array into the result at once.

- ownership: may keep a value of type a twice

```geng
mapAndFlatten : (a -> Array b) -> Array a -> Array b
```

Map a given function onto an array, then flatten the resulting array.

    mapAndFlatten f xs == flatten (map f xs)

It costs O(n) plus the total length of the arrays the function answers.

- ownership: may call `fn` more than once
- ownership: lends `fn` its 1st argument to look at

```geng
intersperse : a -> Array a -> Array a
```

Places the given value between all members of the given array.

    intersperse "on" [ "turtles", "turtles", "turtles"] == [ "turtles", "on", "turtles", "on", "turtles"]

It costs O(n).

- ownership: takes `sep`
- ownership: takes `xs`
- ownership: may keep a value of type a twice

```geng
map2 : (a -> b -> result) -> Array a -> Array b -> Array result
```

Combine two arrays, combining them with the given function.
If one array is longer, the extra elements are dropped.

    map2 (\x y -> { x = x, y = y }) [ 1 ] [ 2 ] == [ { x = 1, y = 2 } ]

It costs O(n) in the length of the shorter array.

- ownership: may call `fn` more than once
- ownership: lends `fn` its 1st argument to look at
- ownership: lends `fn` its 2nd argument to look at

```geng
map3 : (a -> b -> c -> result) -> Array a -> Array b -> Array c -> Array result
```

Combine three arrays, combining them with the given function.
If one array is longer, the extra elements are dropped.

    map3 (\x y z -> { x = x, y = y, z = z }) [ 1 ] [ 2 ] [ 3 ] == [ { x = 1, y = 2, z = 3 } ]

It costs O(n) in the length of the shortest array.

- ownership: may call `fn` more than once
- ownership: lends `fn` its 1st argument to look at
- ownership: lends `fn` its 2nd argument to look at
- ownership: lends `fn` its 3rd argument to look at

## Deconstruct

```geng
slice : Int -> Int -> Array a -> Array a
```

Get a sub section of an array: `(slice start end array)`.

The `start` is a zero-based index where we will start our slice.
The `end` is a zero-based index that indicates the end of the slice.
The slice extracts up to, but no including, the `end`.

Both `start` and `end` can be negative, indicating an offset from the end
of the array. Removing the last element of the array can be expressed as:

    `slice 0 -1 arr`.

In the case of an impossible slice, the empty array is returned.

It costs O(1) on JavaScript and natively, where it answers a view, unless the
slice is very short or would keep under a quarter of the buffer it holds alive,
where it copies its m elements, O(m); on the BEAM it is a view of a tree in
O(log n) when it drops at most 32 elements from the end of a tree, or at most
32 in all from a long tuple, which it first makes a tree at O(n), and otherwise
it copies its m elements, O(m).

- refinement: argument 1 is `from`
- refinement: argument 2 is `to`
- refinement: argument 3 is `array`
- refinement: the result `r`: Array.length r <= Array.length array && (to < 0 || Array.length r <= to) && (from < 0 || to < from || Array.length array < to || Array.length r == to - from)
- ownership: takes `array`

```geng
takeFirst : Int -> Array a -> Array a
```

Take the first `n` elements from the array: at most `n` of them, as its
result refinement says, all of them when `n` is more than its length, and none
when it is 0 or less.

    takeFirst 2 [ 1, 2, 3 ] == [ 1, 2 ]
    takeFirst -1 [ 1, 2, 3 ] == []

It costs what [`slice`](#slice) costs.

- refinement: argument 1 is `n`
- refinement: argument 2 is `array`
- refinement: the result `r`: Array.length r <= Array.length array && (n < 0 || Array.length r <= n) && (n < 0 || Array.length array < n || Array.length r == n) && (0 <= n || Array.length r == 0)
- ownership: takes `array`

```geng
takeLast : Int -> Array a -> Array a
```

Take the last `n` elements from the array, all of them when `n` is more
than its length.

    takeLast 2 [ 1, 2, 3 ] == [ 2, 3 ]

    takeLast 5 [ 1, 2, 3 ] == [ 1, 2, 3 ]

It costs what [`slice`](#slice) costs.

- refinement: argument 1 is `n`
- refinement: argument 2 is `array`
- refinement: the result `r`: Array.length r <= Array.length array && (n < 0 || Array.length array < n || Array.length r == n) && (n <= Array.length array || Array.length r == Array.length array)
- ownership: takes `array`

```geng
dropFirst : Int -> Array a -> Array a
```

Remove the first `n` elements of the array, all of them when `n` is more
than its length, and none when it is 0 or less.

    dropFirst 5 [ 1 ] == []
    dropFirst 1 [ 1, 2, 3 ] == [ 2, 3 ]
    dropFirst -1 [ 1, 2, 3 ] == [ 1, 2, 3 ]

It costs what [`slice`](#slice) costs, and a loop of `dropFirst 1` is linear on
every target.

- refinement: argument 1 is `n`
- refinement: argument 2 is `array`
- refinement: the result `r`: Array.length r <= Array.length array && (n < 0 || Array.length array < n || Array.length r == Array.length array - n) && (0 <= n || Array.length r == Array.length array)
- ownership: takes `array`

```geng
dropLast : Int -> Array a -> Array a
```

Remove the last `n` elements of the array, all of them when `n` is more
than its length.

    dropLast 1 [ 1, 2, 3 ] == [ 1, 2 ]

    dropLast 5 [ 1, 2, 3 ] == []

It costs what [`slice`](#slice) costs, and a loop of `dropLast 1` is linear on
every target.

- refinement: argument 1 is `n`
- refinement: argument 2 is `array`
- refinement: the result `r`: Array.length r <= Array.length array && (n < 0 || Array.length array < n || Array.length r == Array.length array - n) && (n <= Array.length array || Array.length r == 0)
- ownership: takes `array`

```geng
popFirst : Array a -> Maybe { first : a, rest : Array a }
```

Split an array into its first element, and its remaining elements, if possible.

    popFirst [ 1, 2, 3 ] == Just { first = 1, rest = [ 2, 3 ] }

It costs O(1) amortized on JavaScript and natively and O(log n) on the BEAM
once the array is a tree, which the first pop of a long array makes it, at
O(n), so a loop of `popFirst` is linear on every target.

- refinement: argument 1 is `array`
- refinement: the result `r`: Maybe.isJust r == (Array.length array > 0)
- ownership: takes `array`
- ownership: answers a borrow of `array`

```geng
popLast : Array a -> Maybe { last : a, initial : Array a }
```

Split an array into its last element, and its remaining elements, if possible.

    popFirst [ 1, 2, 3 ] == Just { last = 3, initial = [ 1, 2 ] }

It costs O(1) amortized on JavaScript and natively and O(log n) on the BEAM
once the array is a tree, which the first pop of a long array makes it, at
O(n), so a loop of `popLast` is linear on every target.

- refinement: argument 1 is `array`
- refinement: the result `r`: Maybe.isJust r == (Array.length array > 0)
- ownership: takes `array`
- ownership: answers a borrow of `array`
- ownership: may keep a value of type a twice

```geng
partition : (a -> Bool) -> Array a -> { trues : Array a, falses : Array a }
```

Divide elements into two arrays based on the result of a boolean test.

    partition (\x -> x < 3) [ 0, 1, 2, 3, 4, 5 ] == { trues = [ 0, 1, 2 ], falses = [ 3, 4, 5 ] }

It costs O(n).

- ownership: may call `fn` more than once
- ownership: may keep a value of type a twice
- ownership: lends `fn` its 1st argument to look at

## Sort

```geng
sort : Ord a => Array a -> Array a
```

Sort values from lowest to highest

    sort [ 3, 1, 5 ] == [ 1, 3, 5 ]

It costs O(n log n) comparisons, and O(n) on an array already in order.

- refinement: argument 1 is `array`
- refinement: the result `r`: Array.length r == Array.length array
- ownership: takes `array`

```geng
sortBy : Ord b => (a -> b) -> Array a -> Array a
```

Sort values by a derived property.

    sortBy String.length [ "mouse", "cat" ] == [ "cat", "mouse" ]

It costs O(n log n) comparisons, calling the function once for each element,
and O(n) on an array already in order by it.

- refinement: argument 2 is `array`
- refinement: the result `r`: Array.length r == Array.length array
- ownership: may call `toKey` more than once
- ownership: lends `toKey` its 1st argument to look at

```geng
sortWith : (a -> a -> Order) -> Array a -> Array a
```

Sort values with a custom comparison function.

    sortWith flippedComparison [1,2,3,4,5] == [5,4,3,2,1]

    flippedComparison a b =
        when compare a b is
          LT -> GT
          EQ -> EQ
          GT -> LT

This is also the most general sort function, allowing you to define any other: `sort == sortWith compare`

It costs O(n log n) comparisons, and O(n) on an array already in order.

- refinement: argument 2 is `array`
- refinement: the result `r`: Array.length r == Array.length array
- ownership: may call `fn` more than once
- ownership: takes `array`
- ownership: may keep a value of type a twice
- ownership: lends `fn` its 1st argument to look at
- ownership: lends `fn` its 2nd argument to look at
