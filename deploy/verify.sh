#!/bin/bash
# Says yes only to an image that ci.yml built from main in this repository, and signed:
#   deploy/verify.sh ghcr.io/the-blog-team/blog-api@sha256:57a2...
set -euo pipefail
image=$1

gh attestation verify "oci://$image" --repo the-blog-team/blog \
  --signer-workflow the-blog-team/blog/.github/workflows/ci.yml --source-ref refs/heads/main
echo "$image: built by ci.yml from main, and signed"
