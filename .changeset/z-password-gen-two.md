---
"z-password-gen": major
---

[prose: 2.0.0 from the monorepo. ES module only, with types; no global build. `PasswordGen` is a named export, made with options (`length`, `sets`). The snake_case statics are gone: `CHARACTER_SETS`, `MINIMUM_LENGTH` and `randomInteger` are exports. Out-of-range values throw a RangeError in place of being ignored or logged. Unknown set letters throw in place of writing "undefined" into the keyspace; a set named twice is taken once.]
