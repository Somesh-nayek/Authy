import { createPublicKey } from "crypto";
export function pemToJwk(pem, kid) {
    const keyObject = createPublicKey(pem);
    const jwk = keyObject.export({ format: "jwk" });
    return {
        kty: "RSA",
        use: "sig",
        kid,
        alg: "RS256",
        n: jwk.n,
        e: jwk.e,
    };
}
