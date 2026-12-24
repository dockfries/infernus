# @infernus/ompp

[![npm](https://img.shields.io/npm/v/@infernus/ompp)](https://www.npmx.dev/package/@infernus/ompp) ![npm](https://img.shields.io/npm/dw/@infernus/ompp) ![npm bundle size](https://img.shields.io/bundlephobia/minzip/@infernus/ompp)

A wrapper of the popular [OpenMP-Plus component](https://github.com/Rohatcengizhanbucak/OpenMP-Plus) for samp-node.

## Getting started

```sh
pnpm add @infernus/core @infernus/ompp
```

### `OnPlayerStunt` details

Upstream declares `OnPlayerStunt(playerid, stuntid, money, details[])`.
The wrapper registers the identifier `iiiai`: the `a` specifier reads the
cell following the details pointer as the array length. The trailing `i` only
consumes that length cell and is ignored by `samp-node`. The callback context
contains `player`, `stuntId`, `money`, and `details`.

## Example

TODO
