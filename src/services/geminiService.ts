import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface GenerationOptions {
  prompt: string;
  style?: string;
  aspectRatio?: "16:9" | "1:1" | "4:3" | "9:16";
  referenceImage?: string; // base64 data URL
}

export async function generateThumbnail({ prompt, style, aspectRatio = "16:9", referenceImage }: GenerationOptions) {
  const styleName = style || "Professional";
  const textPart = {
    text: `YouTube thumbnail style: ${styleName}. Subject: ${prompt}. High contrast, vibrant colors, clickbait-worthy, professional lighting, 4k, highly detailed.${referenceImage ? " Use the provided image as a visual reference for the scene/subject." : ""}`
  };

  const parts: any[] = [textPart];

  if (referenceImage) {
    const base64Data = referenceImage.split(',')[1];
    const mimeType = referenceImage.split(';')[0].split(':')[1];
    parts.push({
      inlineData: {
        data: base64Data,
        mimeType: mimeType
      }
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: parts,
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio,
        },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image data returned from Gemini");
  } catch (error) {
    console.error("Error generating image:", error);
    throw error;
  }
}
