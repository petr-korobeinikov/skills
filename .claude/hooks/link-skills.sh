#!/bin/sh
# Claude Code reads .claude/skills/ one level deep: link every skill under skills/ there by its name.
# Commands go by absolute path, so an alias, function, or shim of the same name never runs instead.
set -eu

root=${CLAUDE_PROJECT_DIR:-$(cd "$(/usr/bin/dirname "$0")/../.." && pwd)}
links=$root/.claude/skills

die() {
    echo "link-skills: $*" >&2
    exit 1
}

# Skill folders relative to the repo root; SKILL.md under references/ or scripts/ is an example, not a skill.
skill_dirs() {
    /usr/bin/find skills -name SKILL.md -not -path '*/references/*' -not -path '*/scripts/*' \
        | /usr/bin/sed 's|/SKILL.md$||' \
        | /usr/bin/sort
}

# Links left behind by a moved, renamed, or deleted skill.
prune_dangling() {
    for link in "$links"/*; do
        if [ -L "$link" ] && [ ! -e "$link" ]; then
            /bin/rm "$link"
        fi
    done
}

link_skill() {
    dir=$1
    name=${dir##*/}
    link=$links/$name
    target=../../$dir

    if [ -e "$link" ] && [ ! -L "$link" ]; then
        die ".claude/skills/$name is not a symlink; remove it"
    fi
    if [ -L "$link" ] && [ "$(/usr/bin/readlink "$link")" != "$target" ]; then
        die "two skills named '$name': $(/usr/bin/readlink "$link") and $target"
    fi

    /bin/ln -sfn "$target" "$link"
}

/bin/mkdir -p "$links"
cd "$root"

prune_dangling
skill_dirs | while read -r dir; do
    link_skill "$dir"
done
