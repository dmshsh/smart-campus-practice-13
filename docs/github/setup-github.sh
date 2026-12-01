#!/usr/bin/env bash
# Practice #13 — create the issues, the pull request and the review thread on GitHub.
#
# Run this from the root of the repository, on a machine where the GitHub CLI is
# authenticated as the repository owner:
#
#   gh auth status          # must show you as logged in
#   bash docs/github/setup-github.sh
#
# It is idempotent enough to be safe to read first: it only creates things, never deletes.
set -euo pipefail

REPO="${REPO:-dmshsh/smart-campus-practice-13}"
ME="$(gh api user --jq .login)"
cd "$(git rev-parse --show-toplevel)"

say() { printf '\n=== %s ===\n' "$1"; }

say "labels"
for spec in "validation:0366d6" "ac6:5319e7" "regression:fbca04" "practice-13:0e8a16" \
            "follow-up:d4c5f9" "test:1d76db"; do
  gh api -X POST "repos/$REPO/labels" -f name="${spec%%:*}" -f color="${spec##*:}" >/dev/null 2>&1 \
    || echo "label ${spec%%:*} already exists"
done

say "issues"
I1=$(gh api -X POST "repos/$REPO/issues" \
  -f title='Improve the feedback for a duration longer than 120 minutes' \
  -F body=@docs/github/issue-1.md \
  -f 'labels[]=bug' -f 'labels[]=validation' -f 'labels[]=ac6' -f 'labels[]=practice-13' \
  -f "assignees[]=$ME" --jq .number)
I2=$(gh api -X POST "repos/$REPO/issues" \
  -f title='Add a regression test for a 121-minute request' \
  -F body=@docs/github/issue-2.md \
  -f 'labels[]=test' -f 'labels[]=regression' -f 'labels[]=practice-13' \
  -f "assignees[]=$ME" --jq .number)
I3=$(gh api -X POST "repos/$REPO/issues" \
  -f title='Two different texts for the same "over 120 minutes" rule' \
  -F body=@docs/github/issue-3.md \
  -f 'labels[]=validation' -f 'labels[]=ac6' -f 'labels[]=follow-up' -f 'labels[]=practice-13' \
  -f "assignees[]=$ME" --jq .number)
echo "issues: #$I1 #$I2 #$I3"

say "pull request"
PR=$(gh api -X POST "repos/$REPO/pulls" \
  -f title='fix(validation): explain how far over the limit a duration is' \
  -f head='fix/duration-feedback' -f base='main' \
  -F body=@docs/github/pull-request.md --jq .number)
echo "PR: #$PR  https://github.com/$REPO/pull/$PR"

say "review thread"
for f in docs/github/review/0*.md; do
  echo "posting $f"
  gh api -X POST "repos/$REPO/issues/$PR/comments" -F body=@"$f" --jq .html_url
done

cat <<EOF

Done.
  issues     : #$I1 (fix) #$I2 (tests) #$I3 (follow-up)
  pull request: https://github.com/$REPO/pull/$PR

Next, by hand:
  1. If a teammate reviews, add them as a collaborator and request their review:
       gh api -X POST repos/$REPO/pulls/$PR/requested_reviewers -f 'reviewers[]=THEIR_LOGIN'
     Their approval is what satisfies the review gate; the author cannot approve their own PR.
  2. Merge once the gate is satisfied:
       gh api -X PUT repos/$REPO/pulls/$PR/merge -f merge_method=merge
  3. Record the final history:
       git fetch origin && git log --oneline --graph origin/main | head -20 > docs/evidence/09-final-history.txt
EOF
