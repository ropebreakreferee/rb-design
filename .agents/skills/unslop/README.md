# Unslop

Every agent writes to the rules in [SKILL.md](SKILL.md). Rule 12 in [the rules every chief follows](https://github.com/ropebreakreferee/RopeBreakDotNet-docs/blob/main/docs/agents/README.md) makes it binding (owner's ruling, December 7, 2026).

## Source and license

- **Source.** [`pstack/skills/unslop/SKILL.md`](https://github.com/cursor/plugins/blob/dc596cc050ee187d0a3d67360e764e4c8238f543/pstack/skills/unslop/SKILL.md) in `cursor/plugins`, copied at commit `dc596cc` on December 7, 2026. Only its frontmatter differs, as described below.
- **License.** MIT, copyright 2026 Lauren Tan. The license comes from [`pstack/LICENSE`](https://github.com/cursor/plugins/blob/dc596cc050ee187d0a3d67360e764e4c8238f543/pstack/LICENSE), and the plugin's `plugin.json` names MIT too. MIT allows copying if the notice goes with the copy, so [LICENSE](LICENSE) sits beside the copy.

## The copy in this repository

This is a copy of [the one in the docs repository](https://github.com/ropebreakreferee/RopeBreakDotNet-docs/blob/main/.agents/skills/unslop), which is the source for every repository. Agent tools that read `.agents/skills/` load it from here. Claude Code reads `.claude/skills/` instead, so `.claude/skills/unslop` is a symlink to this folder. It drops one line of the source's frontmatter, `disable-model-invocation: true`. That setting stops a model from calling the skill on its own, and here every agent must apply it to everything it writes. The rules themselves are unchanged.

## How agents apply it

- The skill covers writing style only. It gives agents no other instruction, so nothing in it changes what an agent may do.
- The rule numbers skip 1, 2, 4, 6 and 21 because the source removed those rules and keeps the numbers stable. Cite a rule by its number, for example "unslop 13".
- Where the skill and the docs disagree, the docs win. The signature that the [engineering and operations](https://github.com/ropebreakreferee/RopeBreakDotNet-docs/blob/main/docs/prd/04-engineering-and-operations.md) document requires stays as written.

## Updating the copy

Change the copy in the docs repository first. Once that merges, copy [SKILL.md](SKILL.md) and [LICENSE](LICENSE) here unchanged.
