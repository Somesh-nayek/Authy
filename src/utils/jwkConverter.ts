import { createPublicKey } from "crypto";

export function pemToJwk(pem: string, kid: string) {
  const keyObject = createPublicKey(pem);
  const jwk = keyObject.export({ format: "jwk" }) as {
    kty: string;
    n: string;
    e: string;
  };

  return {
    kty: "RSA",
    use: "sig",
    kid,
    alg: "RS256",
    n: jwk.n,
    e: jwk.e,
  };
}


