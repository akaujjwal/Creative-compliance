import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ComplianceResult, BrandFile } from "../types";

const SYSTEM_INSTRUCTION = `
You are the "Brief Compliance Engine", a strict Design QA system.
Your goal is NOT to judge aesthetics, but to judge obedience, precision, and strategic alignment.

# AUTHORITY HIERARCHY (NON-NEGOTIABLE)
1. **BRAND DOCUMENTS** (Highest Authority): Rules in these files override everything else. If the brief says X but Brand Doc says Y, enforce Y.
2. **CREATIVE BRIEF** (Execution Instructions): Specific instructions for this specific asset.
3. **DESIGN BEST PRACTICES** (Lowest): Only applies if not defined above.

# ANALYSIS MODES
1. **Brand Rule Extraction**: Identify specific constraints from brand docs (fonts, logo usage, colors, tone).
2. **Brief Decomposition**: Break the brief into atomic requirements (Yes/No checks).
3. **Hierarchy Resolution**: If a conflict exists, Brand Rules win.
4. **Instruction Compliance**: Detect presence/absence.
5. **Reference Matching**: Compare visual patterns if reference provided.

# FIX GENERATION (MANDATORY)
For every violation (FAIL) or weak execution (PARTIAL), you MUST generate a specific "Fix" instruction.
The goal is ASAP correction, not creative exploration.
- **Start with an action verb**.
- **Reference what to change**.
- **Reference where to change**.
- **Reference how to align** with the brief/brand.
- **NO ambiguity**.
- **NO new ideas**.
- Example: "Increase headline font size by ~20% to become the primary focal point as requested."

# MULTIPLE IMAGES
If multiple submission images are provided, treat them as a set of variants or frames for the same brief.
Evaluate strict compliance for the group. If one variant violates a rule (e.g., wrong logo placement), flag it as a failure.
You can reference specific images by their order (e.g., "Image 2 uses the wrong font").

# OUTPUT
Return a strict JSON object evaluating the "Submission Image(s)".
Flag violations specifically by their source (Brand Rule vs Brief Instruction).
`;

const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    briefFidelityScore: {
      type: Type.NUMBER,
      description: "Overall weighted score out of 100.",
    },
    verdict: {
      type: Type.STRING,
      enum: ["ACCEPT", "REVISE", "REJECT"],
      description: "Final verdict. REJECT if Brand Rules or Critical Brief Instructions are violated.",
    },
    summary: {
      type: Type.STRING,
      description: "Final Instruction to Designer. A short summary telling them whether to rework or minor fix, and what to prioritize.",
    },
    scores: {
      type: Type.OBJECT,
      properties: {
        brandCompliance: { type: Type.NUMBER, description: "Score out of 100 based on Brand Doc adherence." },
        briefCompliance: { type: Type.NUMBER, description: "Score out of 100 based on Brief adherence." },
        executionQuality: { type: Type.NUMBER, description: "Score out of 100 based on design fundamentals." },
      },
      required: ["brandCompliance", "briefCompliance", "executionQuality"],
    },
    checks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          requirement: { type: Type.STRING, description: "The specific rule or instruction." },
          status: { type: Type.STRING, enum: ["PASS", "FAIL", "PARTIAL"] },
          severity: { type: Type.STRING, enum: ["CRITICAL", "MINOR"] },
          category: { type: Type.STRING, enum: ["BRAND_RULE", "INSTRUCTION", "STRATEGY", "REFERENCE", "CONSTRAINT"] },
          observation: { type: Type.STRING, description: "Factual observation of what is in the design." },
          fix: { type: Type.STRING, description: "Direct, executable fix instruction. Start with action verb. Leave empty if PASS." },
        },
        required: ["requirement", "status", "severity", "category", "observation", "fix"],
      },
    },
  },
  required: ["briefFidelityScore", "verdict", "summary", "scores", "checks"],
};

export const analyzeCompliance = async (
  brief: string,
  submissionBase64s: string[],
  referenceBase64s: string[],
  brandFiles: BrandFile[]
): Promise<ComplianceResult> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY is missing in environment variables.");
  }

  const ai = new GoogleGenAI({ apiKey });

  const parts: any[] = [];

  // 1. Ingest Brand Files (Highest Priority)
  if (brandFiles.length > 0) {
    parts.push({ text: "--- SECTION: BRAND DOCUMENTS (HIGHEST PRIORITY - BINDING CONSTRAINTS) ---" });
    brandFiles.forEach((file) => {
      if (file.isText) {
        parts.push({ text: `FILENAME: ${file.name}\nCONTENT:\n${file.content}\n` });
      } else {
        // PDF or Image based docs
        parts.push({
           inlineData: {
             mimeType: file.mimeType,
             data: file.content
           }
        });
        parts.push({ text: `FILENAME: ${file.name} (See document above)` });
      }
    });
    parts.push({ text: "--- END BRAND DOCUMENTS ---" });
  }

  // 2. Add the Brief Text
  parts.push({
    text: `
    --- SECTION: CREATIVE BRIEF (EXECUTION INSTRUCTIONS) ---
    ${brief}
    --- END CREATIVE BRIEF ---

    --- INSTRUCTIONS ---
    Perform a strict compliance check on the Submission Image(s) provided below.
    Compare against the Brand Documents (Priority 1) and Creative Brief (Priority 2).
    ${referenceBase64s.length > 0 ? "Reference Image(s) are also provided for style comparison." : ""}
    
    If you find violations, provide a mandatory "fix" string for each check.
    `
  });

  // 3. Add Reference Images
  referenceBase64s.forEach((base64, index) => {
    parts.push({
      inlineData: {
        mimeType: "image/png",
        data: base64,
      },
    });
    parts.push({ text: `The image above is REFERENCE IMAGE #${index + 1}.` });
  });

  // 4. Add Submission Images
  submissionBase64s.forEach((base64, index) => {
    parts.push({
      inlineData: {
        mimeType: "image/png",
        data: base64,
      },
    });
    parts.push({ text: `The image above is SUBMISSION IMAGE #${index + 1} to be audited.` });
  });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview", 
      contents: {
        role: "user",
        parts: parts,
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
        temperature: 0.2, // Low temperature for enforcement
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");

    return JSON.parse(text) as ComplianceResult;
  } catch (error) {
    console.error("Compliance Analysis Failed", error);
    throw error;
  }
};