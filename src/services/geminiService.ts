import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzeScanResults(scanData: any) {
  const prompt = `
You are a cybersecurity expert specializing in Post-Quantum Cryptography (PQC).
Analyze the following TLS scan results for a public-facing application.

Scan Data:
${JSON.stringify(scanData, null, 2)}

Your task:
1. Determine if the asset is "Quantum-Safe" or "Vulnerable".
   - An asset is Quantum-Safe if it uses NIST-standardized Post-Quantum Algorithms (e.g., Kyber, ML-KEM, ML-DSA, X25519Kyber768Draft00) for key exchange or signatures.
   - If the key exchange (ephem) or cipher suite does not indicate a PQC algorithm, it is Vulnerable.
   - Start your response with exactly one of these two labels: **[STATUS: QUANTUM-SAFE]** or **[STATUS: VULNERABLE]**.
2. Generate a Cryptographic Bill of Materials (CBOM) summary.
3. Provide actionable recommendations for migrating to quantum-safe algorithms if it is not PQC ready.

Format your response in Markdown.
`;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: prompt,
    config: {
      temperature: 0.2,
    },
  });

  return response.text;
}
