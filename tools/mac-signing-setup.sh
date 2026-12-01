#!/bin/bash
# Creates the self-signed "GridRoll Local Signing" code-signing certificate
# in the login keychain, once per Mac. `npm run dist:mac` signs GridRoll.app
# with it.
#
# Why: an ad-hoc signed app is identified by macOS only by the hash of that
# exact build, so every rebuild loses its Accessibility permission. Signed
# with a stable certificate, GridRoll is identified as "GridRoll signed by
# this certificate", and the permission survives rebuilds and reinstalls.
#
# The certificate is trusted for code signing only, for the current user.
# macOS asks for the login password once to record that trust.
set -euo pipefail

NAME="GridRoll Local Signing"
KEYCHAIN="$HOME/Library/Keychains/login.keychain-db"
OPENSSL=/usr/bin/openssl   # system LibreSSL: its .p12 files import cleanly into the keychain

if [[ "$(uname)" != "Darwin" ]]; then echo "macOS only." >&2; exit 1; fi

if security find-identity -v -p codesigning | grep -q "\"$NAME\""; then
  echo "\"$NAME\" is already set up."
  exit 0
fi
if security find-certificate -c "$NAME" "$KEYCHAIN" >/dev/null 2>&1; then
  echo "A certificate named \"$NAME\" exists but is not usable for code signing." >&2
  echo "Delete it in Keychain Access (login keychain) and run this again." >&2
  exit 1
fi

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
chmod 700 "$WORK"

cat > "$WORK/cert.cnf" <<EOF
[req]
distinguished_name = dn
x509_extensions = ext
prompt = no
[dn]
CN = $NAME
[ext]
basicConstraints = critical, CA:false
keyUsage = critical, digitalSignature
extendedKeyUsage = critical, codeSigning
subjectKeyIdentifier = hash
EOF

"$OPENSSL" req -new -x509 -newkey rsa:2048 -nodes -days 3650 \
  -config "$WORK/cert.cnf" -keyout "$WORK/key.pem" -out "$WORK/cert.pem" 2>/dev/null
PASS="$("$OPENSSL" rand -hex 16)"
"$OPENSSL" pkcs12 -export -inkey "$WORK/key.pem" -in "$WORK/cert.pem" \
  -name "$NAME" -passout "pass:$PASS" -out "$WORK/cert.p12"

# The key may be used by codesign without a prompt each time.
security import "$WORK/cert.p12" -k "$KEYCHAIN" -P "$PASS" -T /usr/bin/codesign >/dev/null
echo "Imported \"$NAME\" into the login keychain."

echo "macOS will now ask for your login password to trust it for code signing."
security add-trusted-cert -r trustRoot -p codeSign -k "$KEYCHAIN" "$WORK/cert.pem"

if security find-identity -v -p codesigning | grep -q "\"$NAME\""; then
  echo "Done: \"$NAME\" is ready. Build with: npm run dist:mac"
else
  echo "The certificate was imported but is not yet valid for code signing." >&2
  exit 1
fi
