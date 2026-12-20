# Publisher keys

Generate a fresh Ed25519 pair for each family. From the fork root, with OpenSSL 3,
Node 24 and GitHub CLI authenticated to the intended repository:

```sh
umask 077
tmp=$(mktemp -d)
openssl genpkey -algorithm Ed25519 -out "$tmp/key.pem"
node -e "console.log(require('crypto').createPublicKey(require('fs').readFileSync(process.argv[1])).export({format:'jwk'}).x)" "$tmp/key.pem" > keys/publisher.ed25519.pub
gh secret set RECIPES_SIGNING_KEY < "$tmp/key.pem"
rm "$tmp/key.pem"
rmdir "$tmp"
```

Check that secret creation succeeded before deleting the temporary key. Its only
persistent home is the Actions secret `RECIPES_SIGNING_KEY` (multiline PKCS#8 PEM).
Never commit it, log it or upload it as an artifact. Protect main and review changes
to workflows, scripts and dependencies before merging.

Commit `keys/publisher.ed25519.pub`: the JWK `x` value, 32 raw bytes encoded as
43 unpadded base64url characters. CI checks that it matches the secret. Publish the
grouped fingerprint independently. Changing an existing pinned key requires a
coordinated trust migration; this template handles initial issuance only.
