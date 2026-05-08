export async function computeDigest(body: string): Promise<string> {
  const encoded = new TextEncoder().encode(body);
  const hash = await crypto.subtle.digest("SHA-256", encoded);
  const b64 = btoa(String.fromCharCode(...new Uint8Array(hash)));
  return `SHA-256=${b64}`;
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const decoded = atob(pem);
  const binary = new Uint8Array(decoded.length);
  for (let i = 0; i < decoded.length; i++) {
    binary[i] = decoded.charCodeAt(i);
  }
  return binary.buffer;
}

export async function buildSignatureHeader(
  headersToSign: Record<string, string>,
  keyId: string,
  privateKeyPemBase64: string,
): Promise<string> {
  const keyData = pemToArrayBuffer(privateKeyPemBase64);
  const privateKey = await crypto.subtle.importKey(
    "pkcs8",
    keyData,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const headerNames = Object.keys(headersToSign);
  const signingString = headerNames
    .map((name) => `${name.toLowerCase()}: ${headersToSign[name]}`)
    .join("\n");

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    privateKey,
    new TextEncoder().encode(signingString),
  );
  const signatureB64 = btoa(String.fromCharCode(...new Uint8Array(signature)));

  return `keyId="${keyId}",algorithm="rsa-sha256",headers="${headerNames.join(" ").toLowerCase()}",signature="${signatureB64}"`;
}
