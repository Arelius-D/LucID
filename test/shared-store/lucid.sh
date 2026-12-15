#!/bin/sh
# Shared-store tests (docs/multi-instance/shared-store.md, "What was tested").
# Everything runs in containers: the S3 gateway, the LucID servers, the test clients.
#
#   WORK         scratch directory: the bucket's files, the servers' DATA_DIRs and
#                what the tests keep between steps (required)
#   REPO         the LucID checkout (default: two levels above this script)
#   T_PREFIX     the shared store's folder in the bucket (default lucid-vault)
#   NAME_PREFIX  prefix of every container name (default lucid-test-)
#
#   lucid.sh s3 start|stop|restart|rm      Versity S3 Gateway on 127.0.0.1:4290, bucket lucid-test
#   lucid.sh server <ID> <port> [docker run args...]
#                                          a shared-mode server, DATA_DIR $WORK/<ID>, INSTANCE_ID <ID>
#   lucid.sh single <port> <dir> [docker run args...]
#                                          a server without VAULT_S3_*, DATA_DIR $WORK/<dir>
#   lucid.sh client <name> <script> [args...]
#                                          node <this folder>/<script> on the host network
#   lucid.sh cli <command> [args...]       node server.js <command> in shared mode
#   lucid.sh rm <name...>                  removes containers <NAME_PREFIX><name>
#
# The sequence the document reports (A on 4201, B on 4202):
#
#   lucid.sh s3 start
#   lucid.sh client probe probe-s3.mjs                    conditional writes of the bucket
#   lucid.sh server A 4201; lucid.sh server B 4202
#   lucid.sh client t multi.mjs setup
#   lucid.sh client t multi.mjs a
#   lucid.sh client t multi.mjs b 50                      then: docker logs ... | grep -c cas=lost
#   lucid.sh client t multi.mjs c 10
#   lucid.sh client t multi.mjs f
#   lucid.sh client t multi.mjs verify
#   (e) in parallel: lucid.sh client bA multi.mjs burst http://127.0.0.1:4201 400 A1
#                    lucid.sh client bB multi.mjs burst http://127.0.0.1:4202 60 B1 60
#       after a few seconds: docker kill <NAME_PREFIX>a; when both end:
#       lucid.sh client t multi.mjs verify A1 B1; lucid.sh rm a; lucid.sh server A 4201
#   lucid.sh client t crashsim.mjs; lucid.sh cli history; lucid.sh cli retention
#   lucid.sh client t multi.mjs write http://127.0.0.1:4202; lucid.sh cli history; lucid.sh cli retention
#   (d) lucid.sh client t multi.mjs keys
#       lucid.sh client mon multi.mjs monitor 75 &        (and, for the second run, also:
#                                                          lucid.sh client hold multi.mjs hold 60 &)
#       lucid.sh s3 stop; wait for 503 on both; lucid.sh client t multi.mjs write-cached
#       lucid.sh s3 restart; lucid.sh client t multi.mjs write http://127.0.0.1:4201
#   lucid.sh client t allstates.mjs <prefix>              every state still complete
#   single server: lucid.sh single 4210 single; lucid.sh client t single.mjs http://127.0.0.1:4210 /work/single
#       (once on the unchanged release, once on this branch; the outputs must be equal)
set -e
: "${WORK:?set WORK to a scratch directory}"
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=${REPO:-$(cd "$HERE/../.." && pwd)}
PREFIX=${T_PREFIX:-lucid-vault}
NP=${NAME_PREFIX:-lucid-test-}
U="$(id -u):$(id -g)"
IMAGE=node:24-alpine
S3ENV="-e VAULT_S3_ENDPOINT=http://127.0.0.1:4290 -e VAULT_S3_BUCKET=lucid-test -e VAULT_S3_ACCESS_KEY_ID=testkey -e VAULT_S3_SECRET_ACCESS_KEY=testsecret12345 -e VAULT_S3_REGION=us-east-1"

what="$1"
[ $# -gt 0 ] && shift
case "$what" in
  s3)
    case "$1" in
      start)
        mkdir -p "$WORK/s3/lucid-test"
        docker run -d --name "${NP}s3" -u "$U" -p 127.0.0.1:4290:7070 -v "$WORK/s3:/data/s3" \
          -e ROOT_ACCESS_KEY=testkey -e ROOT_SECRET_KEY=testsecret12345 \
          -e VGW_BACKEND=posix -e VGW_BACKEND_ARGS=/data/s3 -e VGW_PORT=:7070 \
          ghcr.io/versity/versitygw:v1.12.0 ;;
      stop) docker stop -t 2 "${NP}s3" ;;
      restart) docker start "${NP}s3" ;;
      rm) docker rm -f "${NP}s3" ;;
      *) echo "lucid.sh s3 start|stop|restart|rm" >&2; exit 2 ;;
    esac ;;
  server)
    ID="$1"; PORT="$2"; shift 2
    mkdir -p "$WORK/$ID"
    # shellcheck disable=SC2086
    docker run -d --name "${NP}$(echo "$ID" | tr 'A-Z' 'a-z')" -u "$U" --network host \
      -v "$REPO:/app:ro" -v "$WORK:/work" -w /app \
      -e PORT="$PORT" -e DATA_DIR="/work/$ID" -e INSTANCE_ID="$ID" \
      $S3ENV -e VAULT_S3_PREFIX="$PREFIX" "$@" \
      "$IMAGE" node server.js ;;
  single)
    PORT="$1"; DIR="$2"; shift 2
    mkdir -p "$WORK/$DIR"
    docker run -d --name "${NP}single" -u "$U" --network host \
      -v "$REPO:/app:ro" -v "$WORK:/work" -w /app \
      -e PORT="$PORT" -e DATA_DIR="/work/$DIR" "$@" \
      "$IMAGE" node server.js ;;
  client)
    NAME="$1"; SCRIPT="$2"; shift 2
    docker run --rm --name "${NP}client-$NAME" -u "$U" --network host \
      -e T_PREFIX="$PREFIX" -e T_A -e T_B -e T_S3_ENDPOINT -e T_S3_BUCKET -e T_S3_REGION \
      -v "$HERE:/tests:ro" -v "$WORK:/work" -w /work \
      "$IMAGE" node "/tests/$SCRIPT" "$@" ;;
  cli)
    mkdir -p "$WORK/cli"
    # shellcheck disable=SC2086
    docker run --rm --name "${NP}cli" -u "$U" --network host \
      -v "$REPO:/app:ro" -v "$WORK:/work" -w /app \
      -e DATA_DIR=/work/cli -e INSTANCE_ID=cli $S3ENV -e VAULT_S3_PREFIX="$PREFIX" \
      "$IMAGE" node server.js "$@" ;;
  rm)
    for n in "$@"; do docker rm -f "${NP}$n" >/dev/null; done ;;
  *)
    sed -n '2,20p' "$0" >&2
    exit 2 ;;
esac
