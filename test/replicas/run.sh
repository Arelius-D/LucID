#!/bin/sh
# The replica tests (docs/multi-instance/replicas.md, What was tested). Needs Docker
# and the repository's node_modules (npm ci, in a container). Every container it
# starts is named exp-rp-* and removed at the end; the data goes to the directory
# given, which should be empty. Ports 4251-4270 on 127.0.0.1.
#
#   sh test/replicas/run.sh <work directory> [<checkout of the base commit, for single mode>]
set -u
WORK=$(mkdir -p "${1:?usage: run.sh <work directory> [base checkout]}" && cd "$1" && pwd)
ORIG=${2:-}
REPO=$(cd "$(dirname "$0")/../.." && pwd)
TOKEN=replica-test-token-0123456789abcdef
U="$(id -u):$(id -g)"
IMG=node:24-alpine
FAILED=0

replica() { # name port peers instance [docker options...]
  name=$1 port=$2 peers=$3 id=$4
  shift 4
  mkdir -p "$WORK/$name"
  docker run -d --name "exp-rp-$name" -u "$U" --network host -v "$REPO:/app:ro" -v "$WORK/$name:/data" -w /app \
    -e PORT="$port" -e DATA_DIR=/data -e PEERS="$peers" -e PEER_TOKEN="$TOKEN" -e INSTANCE_ID="$id" "$@" $IMG node server.js >/dev/null
}
up() { until curl -sf "http://127.0.0.1:$1/health" >/dev/null; do sleep 0.2; done; }
proxy() { curl -s "http://127.0.0.1:4269/$1" >/dev/null; }
client() { # script [docker options...] -- [args...]
  script=$1
  shift
  docker run --rm --name exp-rp-client -u "$U" --network host -v "$REPO/test/replicas:/t:ro" -v "$REPO/public:/app/public:ro" \
    -w /t -e TOKEN="$TOKEN" "$@" $IMG node "$script"
}
scenario() { # name [docker options...]
  s=$1
  shift
  echo "== $s"
  docker run --rm --name exp-rp-client -u "$U" --network host -v "$REPO/test/replicas:/t:ro" -w /t \
    -e TOKEN="$TOKEN" "$@" $IMG node scenarios.mjs "$s" || FAILED=$((FAILED + 1))
}

docker run -d --name exp-rp-proxy -u "$U" --network host -v "$REPO/test/replicas:/t:ro" -w /t $IMG \
  node proxy.mjs 4269 4261:4252 4262:4251 4263:4251 >/dev/null
sleep 1
replica a 4251 http://127.0.0.1:4261 A
replica b 4252 http://127.0.0.1:4262 B
up 4251
up 4252

scenario init
scenario a
scenario b
scenario d
scenario cycle
scenario long
echo "== client-code (public/app.js itself)"
client client-code.mjs || FAILED=$((FAILED + 1))

echo "== c: A killed mid-burst, B written, A back"
docker run -d --name exp-rp-burst -u "$U" --network host -v "$REPO/test/replicas:/t:ro" -w /t -e TOKEN="$TOKEN" $IMG \
  node scenarios.mjs burst >/dev/null
sleep 4
docker kill exp-rp-a >/dev/null
docker wait exp-rp-burst >/dev/null
docker logs exp-rp-burst 2>&1 | head -1
ACKED=$(docker logs exp-rp-burst 2>&1 | tail -1)
docker rm exp-rp-burst >/dev/null
sleep 3
docker start exp-rp-a >/dev/null
scenario verify-c -e ACKED="$ACKED"

echo "== a third instance, started while A is out of reach"
proxy partition
replica c 4255 http://127.0.0.1:4263 C
up 4255
scenario fresh-heal -e C=http://127.0.0.1:4255
proxy partition
replica d 4256 http://127.0.0.1:4263 D
up 4256
scenario fresh-split -e D=http://127.0.0.1:4256
proxy heal

echo "== settings a replica refuses to start with"
refuse() { # what, then docker options
  what=$1
  shift
  out=$(docker run --rm --name exp-rp-config -u "$U" --network host -v "$REPO:/app:ro" -w /app -e PORT=4259 -e DATA_DIR=/tmp/d "$@" \
    $IMG node server.js 2>&1)
  code=$?
  if [ $code -eq 1 ] && echo "$out" | grep -q 'Not starting'; then echo "PASS  refuses $what: $out"; else echo "FAIL  $what: exit $code: $out"; FAILED=$((FAILED + 1)); fi
}
refuse 'PEERS without PEER_TOKEN' -e PEERS=http://127.0.0.1:4251
refuse 'a PEER_TOKEN under 16 characters' -e PEERS=http://127.0.0.1:4251 -e PEER_TOKEN=short
refuse 'PEERS with BACKUP_DIR=off' -e PEERS=http://127.0.0.1:4251 -e PEER_TOKEN="$TOKEN" -e BACKUP_DIR=off
refuse 'a peer that is not a web address' -e PEERS=ftp://127.0.0.1:4251 -e PEER_TOKEN="$TOKEN"

echo "== single instance (no PEERS)"
mkdir -p "$WORK/single"
docker run -d --name exp-rp-single -u "$U" --network host -v "$REPO:/app:ro" -v "$WORK/single:/data" -w /app \
  -e PORT=4253 -e DATA_DIR=/data $IMG node server.js >/dev/null
up 4253
scenario single -e SINGLE=http://127.0.0.1:4253
if [ -n "$ORIG" ]; then
  echo "== single instance, the base commit, same scenario"
  mkdir -p "$WORK/single-base"
  docker run -d --name exp-rp-single-base -u "$U" --network host -v "$ORIG:/app:ro" -v "$REPO/node_modules:/nm:ro" -e NODE_PATH=/nm \
    -v "$WORK/single-base:/data" -w /app -e PORT=4254 -e DATA_DIR=/data $IMG node server.js >/dev/null
  up 4254
  scenario single -e SINGLE=http://127.0.0.1:4254
fi

S3IMG=ghcr.io/versity/versitygw:v1.12.0
if docker image inspect $S3IMG >/dev/null 2>&1; then
  echo "== off-site backup: one bucket prefix per replica"
  mkdir -p "$WORK/s3/lucid"
  docker run -d --name exp-rp-s3 -u "$U" --network host -v "$WORK/s3:/gw" $S3IMG \
    --access lucidtest --secret lucidtestsecret --port 127.0.0.1:4270 posix /gw >/dev/null
  sleep 1
  bucket() { # prefix: the docker options for the gateway above
    printf -- '-e %s ' BACKUP_S3_ENDPOINT=http://127.0.0.1:4270 BACKUP_S3_BUCKET=lucid BACKUP_S3_ACCESS_KEY_ID=lucidtest \
      BACKUP_S3_SECRET_ACCESS_KEY=lucidtestsecret BACKUP_S3_REGION=us-east-1 BACKUP_S3_PREFIX="$1"
  }
  # shellcheck disable=SC2046
  replica e 4257 http://127.0.0.1:4258 E $(bucket shared)
  # shellcheck disable=SC2046
  replica f 4258 http://127.0.0.1:4257 F $(bucket shared)
  up 4257
  up 4258
  scenario s3-shared -e E=http://127.0.0.1:4257 -e F=http://127.0.0.1:4258
  for n in e f; do docker logs "exp-rp-$n" 2>&1 | grep 'off-site' | sed "s/^/$n: /"; done
  docker rm -f exp-rp-f >/dev/null
  # shellcheck disable=SC2046
  replica f 4258 http://127.0.0.1:4257 F $(bucket replica-f)
  up 4258
  scenario s3-own -e E=http://127.0.0.1:4257 -e F=http://127.0.0.1:4258
fi

echo "== logs"
for n in a b c d e f; do
  echo "-- $n"
  docker logs "exp-rp-$n" 2>&1 | grep -E 'replica|Replicas|off-site'
done

docker rm -f $(docker ps -aq --filter name=^exp-rp-) >/dev/null
echo "$FAILED scenario(s) failed"
exit $FAILED
