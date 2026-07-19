# Attribution

The `brainstorm`, `grill`, and `spec` skills in this directory are adapted
from the open-source [`mattpocock/skills`](https://github.com/mattpocock/skills)
repository, specifically the `grilling` / `grill-me` and `to-spec` skill
definitions (see `skills-lock.json` at the repo root, which pins Mellon's use
of other skills from the same source for repo-local agent work).

They are **not copies** — each body has been rewritten from scratch for the
Mellon planning-workspace domain (files, folders, workspaces, documents) and
for the assistant's staged conversation flow (brainstorm -> grill -> spec).
Only the underlying behavioural pattern (ask one question at a time and take
a position; attack the weakest assumption and refuse to be agreeable;
synthesize a structured spec instead of interviewing) is carried over.

The `diagram` skill is original to Mellon (constrained IR for the canvas
component library) and is not adapted from that upstream source.

## Source licence

`mattpocock/skills` is MIT licensed:

```
MIT License

Copyright (c) 2026 Matt Pocock

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

Retrieved from `https://github.com/mattpocock/skills/blob/main/LICENSE` on
2026-07-19 via the GitHub API (`gh api repos/mattpocock/skills/license`).
